import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as ecr from 'aws-cdk-lib/aws-ecr';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as servicediscovery from 'aws-cdk-lib/aws-servicediscovery';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as logs from 'aws-cdk-lib/aws-logs';

export class InfraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // ===========================================
    // 1. VPC・ネットワーク
    // ===========================================
    const vpc = new ec2.Vpc(this, 'TestVpc', {
      maxAzs: 2,
      natGateways: 1,
      subnetConfiguration: [
        {
          name: 'Public',
          subnetType: ec2.SubnetType.PUBLIC,
          cidrMask: 24,
        },
        {
          name: 'Private',
          subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS,
          cidrMask: 24,
        },
      ],
    });

    // ===========================================
    // 2. Security Groups
    // ===========================================

    // EC2用Security Group
    const ec2SecurityGroup = new ec2.SecurityGroup(this, 'Ec2SecurityGroup', {
      vpc,
      description: 'Security group for test execution EC2',
      allowAllOutbound: true,
    });

    // Fargate用Security Group
    const fargateSecurityGroup = new ec2.SecurityGroup(this, 'FargateSecurityGroup', {
      vpc,
      description: 'Security group for Fargate services',
      allowAllOutbound: true,
    });

    // Aurora用Security Group
    const auroraSecurityGroup = new ec2.SecurityGroup(this, 'AuroraSecurityGroup', {
      vpc,
      description: 'Security group for Aurora PostgreSQL',
      allowAllOutbound: false,
    });

    // Security Group ルール設定
    // EC2 → Fargate (HTTP)
    fargateSecurityGroup.addIngressRule(
      ec2SecurityGroup,
      ec2.Port.tcp(80),
      'Allow HTTP from EC2'
    );

    // Fargate BFF → Fargate Backend (HTTP)
    fargateSecurityGroup.addIngressRule(
      fargateSecurityGroup,
      ec2.Port.tcp(80),
      'Allow HTTP between Fargate services'
    );

    // EC2 → Aurora (PostgreSQL)
    auroraSecurityGroup.addIngressRule(
      ec2SecurityGroup,
      ec2.Port.tcp(5432),
      'Allow PostgreSQL from EC2'
    );

    // Fargate → Aurora (PostgreSQL)
    auroraSecurityGroup.addIngressRule(
      fargateSecurityGroup,
      ec2.Port.tcp(5432),
      'Allow PostgreSQL from Fargate'
    );

    // ===========================================
    // 3. S3バケット（ファイル転送用）
    // ===========================================
    const transferBucket = new s3.Bucket(this, 'TransferBucket', {
      bucketName: `test-automation-transfer-${this.account}`,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      lifecycleRules: [
        {
          expiration: cdk.Duration.days(7),
        },
      ],
    });

    // ===========================================
    // 4. テスト実行用EC2
    // ===========================================

    // SSM用IAMロール
    const ec2Role = new iam.Role(this, 'Ec2Role', {
      assumedBy: new iam.ServicePrincipal('ec2.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('AmazonSSMManagedInstanceCore'),
        iam.ManagedPolicy.fromAwsManagedPolicyName('SecretsManagerReadWrite'),
      ],
    });

    // S3アクセス権限をEC2ロールに追加
    transferBucket.grantReadWrite(ec2Role);

    // User Dataスクリプト
    const userData = ec2.UserData.forLinux();
    userData.addCommands(
      '#!/bin/bash',
      'set -e',
      '',
      '# システムアップデート',
      'yum update -y',
      '',
      '# Node.js 20.x のインストール',
      'curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -',
      'yum install -y nodejs',
      '',
      '# npm グローバルパッケージのインストール',
      'npm install -g @anthropic-ai/claude-code',
      '',
      '# Python pip/pipx のインストール',
      'yum install -y python3-pip',
      'pip3 install pipx',
      'export PATH="$PATH:/root/.local/bin"',
      '',
      '# Postgres MCP (pipx)',
      'pipx install postgres-mcp',
      '',
      '# BFF MCP用の依存パッケージ (FastMCP)',
      'pip3 install fastmcp httpx pyyaml',
      '',
      '# ssm-user用にもpipxパスを設定',
      'echo "export PATH=\\$PATH:/root/.local/bin:/home/ssm-user/.local/bin" >> /home/ssm-user/.bashrc',
      '',
      '# 作業ディレクトリの作成',
      'mkdir -p /home/ssm-user/test-automation',
      'mkdir -p /home/ssm-user/.claude',
      'mkdir -p /home/ssm-user/mcp',
      'chown -R ssm-user:ssm-user /home/ssm-user/test-automation',
      'chown -R ssm-user:ssm-user /home/ssm-user/.claude',
      'chown -R ssm-user:ssm-user /home/ssm-user/mcp',
      '',
      '# 環境変数用ファイルの作成（後で手動設定）',
      'cat > /home/ssm-user/.env.template << EOF',
      '# Anthropic API Key',
      'export ANTHROPIC_API_KEY=your-api-key-here',
      'EOF',
      'chown ssm-user:ssm-user /home/ssm-user/.env.template',
      '',
      'echo "============================================"',
      'echo "EC2 setup completed!"',
      'echo ""',
      'echo "Next steps:"',
      'echo "1. Download files from S3:"',
      'echo "   aws s3 cp s3://<bucket>/.claude/ ~/.claude/ --recursive"',
      'echo "   aws s3 cp s3://<bucket>/.mcp.json.template ~/.mcp.json.template"',
      'echo "   aws s3 cp s3://<bucket>/docs/ ~/docs/ --recursive"',
      'echo "   aws s3 cp s3://<bucket>/mcp/ ~/mcp/ --recursive"',
      'echo ""',
      'echo "2. Install BFF MCP package:"',
      'echo "   cd ~/mcp && pip3 install -e ."',
      'echo ""',
      'echo "3. Set ANTHROPIC_API_KEY:"',
      'echo "   cp ~/.env.template ~/.env"',
      'echo "   vi ~/.env"',
      'echo "   source ~/.env"',
      'echo ""',
      'echo "4. Configure MCP (replace DB credentials):"',
      'echo "   cp ~/.mcp.json.template ~/.mcp.json"',
      'echo "   vi ~/.mcp.json"',
      'echo ""',
      'echo "5. Get Aurora credentials from Secrets Manager:"',
      'echo "   aws secretsmanager get-secret-value --secret-id test-automation/aurora-credentials"',
      'echo "============================================"'
    );

    // EC2インスタンス
    const ec2Instance = new ec2.Instance(this, 'TestExecutionEc2', {
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T3, ec2.InstanceSize.MEDIUM),
      machineImage: ec2.MachineImage.latestAmazonLinux2023(),
      securityGroup: ec2SecurityGroup,
      role: ec2Role,
      userData,
      blockDevices: [
        {
          deviceName: '/dev/xvda',
          volume: ec2.BlockDeviceVolume.ebs(30, {
            volumeType: ec2.EbsDeviceVolumeType.GP3,
          }),
        },
      ],
    });

    // ===========================================
    // 4. Aurora PostgreSQL
    // ===========================================
    const auroraCluster = new rds.DatabaseCluster(this, 'AuroraCluster', {
      engine: rds.DatabaseClusterEngine.auroraPostgres({
        version: rds.AuroraPostgresEngineVersion.VER_16_4,
      }),
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      securityGroups: [auroraSecurityGroup],
      defaultDatabaseName: 'testdb',
      credentials: rds.Credentials.fromGeneratedSecret('testadmin', {
        secretName: 'test-automation/aurora-credentials',
      }),
      writer: rds.ClusterInstance.serverlessV2('Writer', {
        scaleWithWriter: true,
      }),
      serverlessV2MinCapacity: 0.5,
      serverlessV2MaxCapacity: 2,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // ===========================================
    // 5. Service Discovery (Cloud Map)
    // ===========================================
    const namespace = new servicediscovery.PrivateDnsNamespace(this, 'TestNamespace', {
      name: 'test.local',
      vpc,
    });

    // ===========================================
    // 6. ECR リポジトリ
    // ===========================================
    const ecrRepository = new ecr.Repository(this, 'AppRepository', {
      repositoryName: 'test-automation-app',
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      emptyOnDelete: true,
    });

    // ===========================================
    // 7. ECS Cluster & Fargate Services
    // ===========================================
    const ecsCluster = new ecs.Cluster(this, 'EcsCluster', {
      vpc,
      clusterName: 'test-automation-cluster',
    });

    // CloudWatch Logs
    const logGroup = new logs.LogGroup(this, 'AppLogGroup', {
      logGroupName: '/ecs/test-automation-app',
      removalPolicy: cdk.RemovalPolicy.DESTROY,
      retention: logs.RetentionDays.ONE_WEEK,
    });

    // タスク定義 (BFF)
    const bffTaskDefinition = new ecs.FargateTaskDefinition(this, 'BffTaskDefinition', {
      memoryLimitMiB: 512,
      cpu: 256,
    });

    bffTaskDefinition.addContainer('BffContainer', {
      image: ecs.ContainerImage.fromEcrRepository(ecrRepository, 'latest'),
      environment: {
        APP_ROLE: 'bff',
        BACKEND_URL: 'http://backend.test.local',
        DB_HOST: auroraCluster.clusterEndpoint.hostname,
        DB_PORT: '5432',
        DB_DATABASE: 'testdb',
      },
      secrets: {
        DB_USERNAME: ecs.Secret.fromSecretsManager(auroraCluster.secret!, 'username'),
        DB_PASSWORD: ecs.Secret.fromSecretsManager(auroraCluster.secret!, 'password'),
      },
      logging: ecs.LogDrivers.awsLogs({
        streamPrefix: 'bff',
        logGroup,
      }),
      portMappings: [{ containerPort: 80 }],
    });

    // タスク定義 (Backend)
    const backendTaskDefinition = new ecs.FargateTaskDefinition(this, 'BackendTaskDefinition', {
      memoryLimitMiB: 512,
      cpu: 256,
    });

    backendTaskDefinition.addContainer('BackendContainer', {
      image: ecs.ContainerImage.fromEcrRepository(ecrRepository, 'latest'),
      environment: {
        APP_ROLE: 'backend',
        DB_HOST: auroraCluster.clusterEndpoint.hostname,
        DB_PORT: '5432',
        DB_DATABASE: 'testdb',
      },
      secrets: {
        DB_USERNAME: ecs.Secret.fromSecretsManager(auroraCluster.secret!, 'username'),
        DB_PASSWORD: ecs.Secret.fromSecretsManager(auroraCluster.secret!, 'password'),
      },
      logging: ecs.LogDrivers.awsLogs({
        streamPrefix: 'backend',
        logGroup,
      }),
      portMappings: [{ containerPort: 80 }],
    });

    // BFF Fargate Service
    const bffService = new ecs.FargateService(this, 'BffService', {
      serviceName: 'bff-service',
      cluster: ecsCluster,
      taskDefinition: bffTaskDefinition,
      desiredCount: 1,
      securityGroups: [fargateSecurityGroup],
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      cloudMapOptions: {
        name: 'bff',
        cloudMapNamespace: namespace,
        dnsRecordType: servicediscovery.DnsRecordType.A,
      },
    });

    // Backend Fargate Service
    const backendService = new ecs.FargateService(this, 'BackendService', {
      serviceName: 'backend-service',
      cluster: ecsCluster,
      taskDefinition: backendTaskDefinition,
      desiredCount: 1,
      securityGroups: [fargateSecurityGroup],
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      cloudMapOptions: {
        name: 'backend',
        cloudMapNamespace: namespace,
        dnsRecordType: servicediscovery.DnsRecordType.A,
      },
    });

    // ===========================================
    // Outputs
    // ===========================================
    new cdk.CfnOutput(this, 'VpcId', {
      value: vpc.vpcId,
      description: 'VPC ID',
    });

    new cdk.CfnOutput(this, 'Ec2InstanceId', {
      value: ec2Instance.instanceId,
      description: 'EC2 Instance ID for SSM connection',
    });

    new cdk.CfnOutput(this, 'AuroraClusterEndpoint', {
      value: auroraCluster.clusterEndpoint.hostname,
      description: 'Aurora Cluster Endpoint',
    });

    new cdk.CfnOutput(this, 'AuroraSecretArn', {
      value: auroraCluster.secret!.secretArn,
      description: 'Aurora Credentials Secret ARN',
    });

    new cdk.CfnOutput(this, 'EcrRepositoryUri', {
      value: ecrRepository.repositoryUri,
      description: 'ECR Repository URI',
    });

    new cdk.CfnOutput(this, 'TransferBucketName', {
      value: transferBucket.bucketName,
      description: 'S3 Bucket for file transfer',
    });

    new cdk.CfnOutput(this, 'BffServiceUrl', {
      value: 'http://bff.test.local',
      description: 'BFF Service URL (accessible from within VPC)',
    });

    new cdk.CfnOutput(this, 'BackendServiceUrl', {
      value: 'http://backend.test.local',
      description: 'Backend Service URL (accessible from within VPC)',
    });
  }
}
