# MCP自動テストシステム

BFFとバックエンドサーバーに対して、MCPを使ってテスト項目書どおりに結合テストを自動実行するシステム。

## インフラ構成図

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                    AWS                                       │
│  ┌───────────────────────────────────────────────────────────────────────┐  │
│  │                              VPC                                       │  │
│  │                                                                        │  │
│  │  ┌─────────────────────┐    ┌─────────────────────────────────────┐   │  │
│  │  │   Public Subnet     │    │         Private Subnet               │   │  │
│  │  │                     │    │                                      │   │  │
│  │  │  ┌───────────────┐  │    │  ┌─────────────┐  ┌──────────────┐  │   │  │
│  │  │  │  NAT Gateway  │  │    │  │   EC2       │  │   Aurora     │  │   │  │
│  │  │  │               │◄─┼────┼──│  (テスト    │  │  PostgreSQL  │  │   │  │
│  │  │  └───────┬───────┘  │    │  │   実行用)   │  │              │  │   │  │
│  │  │          │          │    │  └──────┬──────┘  └──────▲───────┘  │   │  │
│  │  │          │          │    │         │                │          │   │  │
│  │  │  ┌───────▼───────┐  │    │         │   ┌────────────┘          │   │  │
│  │  │  │    Internet   │  │    │         │   │                       │   │  │
│  │  │  │    Gateway    │  │    │         ▼   │                       │   │  │
│  │  │  └───────────────┘  │    │  ┌──────────┴───────────────────┐   │   │  │
│  │  │                     │    │  │     Service Discovery        │   │   │  │
│  │  └─────────────────────┘    │  │      (Cloud Map)             │   │   │  │
│  │                             │  │  bff.test.local              │   │   │  │
│  │                             │  │  backend.test.local          │   │   │  │
│  │                             │  └──────────┬───────────────────┘   │   │  │
│  │                             │             │                       │   │  │
│  │                             │             ▼                       │   │  │
│  │                             │  ┌──────────────────────────────┐   │   │  │
│  │                             │  │      ECS Cluster (Fargate)   │   │   │  │
│  │                             │  │  ┌────────┐    ┌──────────┐  │   │   │  │
│  │                             │  │  │  BFF   │───►│ Backend  │  │   │   │  │
│  │                             │  │  │Service │    │ Service  │  │   │   │  │
│  │                             │  │  └────────┘    └──────────┘  │   │   │  │
│  │                             │  └──────────────────────────────┘   │   │  │
│  │                             │                                      │   │  │
│  │                             └──────────────────────────────────────┘   │  │
│  └───────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  ┌────────────────┐                                                          │
│  │      ECR       │  Dockerイメージ保存                                      │
│  └────────────────┘                                                          │
└─────────────────────────────────────────────────────────────────────────────┘

外部接続:
  ┌──────────────┐         ┌──────────────┐
  │   開発者PC   │         │  Claude API  │
  │              │         │  (Anthropic) │
  └──────┬───────┘         └──────▲───────┘
         │ SSM Session            │ HTTPS
         │ Manager                │
         ▼                        │
    ┌────────────────────────────┴───┐
    │           EC2 (テスト実行用)    │
    └────────────────────────────────┘
```

## テスト実行フロー（シーケンス図）

```mermaid
sequenceDiagram
    autonumber
    participant Dev as 開発者
    participant EC2 as EC2
    participant Claude as Claude + MCP
    participant BFF as BFF (Fargate)
    participant Backend as Backend (Fargate)
    participant DB as Aurora PostgreSQL

    Dev->>EC2: SSM Session Manager で接続
    Dev->>EC2: Claude CLI 起動

    rect rgb(240, 248, 255)
        Note over Claude: テスト項目書読み込み
        EC2->>Claude: テスト項目書 (md) を渡す
    end

    loop 各テストケース
        rect rgb(255, 250, 240)
            Note over Claude,DB: 1. テストデータ準備
            Claude->>DB: DB MCP: TRUNCATE / INSERT
            DB-->>Claude: 完了
        end

        rect rgb(240, 255, 240)
            Note over Claude,Backend: 2. API リクエスト
            Claude->>BFF: HTTP MCP: POST/GET/PUT/DELETE
            BFF->>Backend: 内部 API 呼び出し
            Backend->>DB: DB 操作
            DB-->>Backend: 結果
            Backend-->>BFF: レスポンス
            BFF-->>Claude: レスポンス
        end

        rect rgb(255, 240, 245)
            Note over Claude,DB: 3. DB 状態確認
            Claude->>DB: DB MCP: SELECT
            DB-->>Claude: 結果
        end

        rect rgb(245, 245, 255)
            Note over Claude: 4. 期待値と照合
            Claude->>Claude: レスポンス + DB 状態を検証
        end

        rect rgb(255, 255, 240)
            Note over Claude,EC2: 5. 結果記録
            Claude->>EC2: テスト結果を md ファイルに記録
        end
    end

    EC2-->>Dev: テスト結果ファイル
```

## コンポーネント詳細

### アプリケーション構成

```
┌─────────────────────────────────────────────────────────┐
│                   1つのDockerイメージ                    │
│                   (Nginx + PHP-FPM)                     │
│  ┌───────────────────────────────────────────────────┐  │
│  │                   Laravel 8                        │  │
│  │                                                    │  │
│  │   APP_ROLE=bff          APP_ROLE=backend          │  │
│  │   ┌─────────────┐       ┌─────────────┐           │  │
│  │   │BffController│       │ Controller  │           │  │
│  │   │             │       │             │           │  │
│  │   │ HTTP Client │──────►│   Model     │──────►DB  │  │
│  │   │ (Backend)   │       │   (直接)    │           │  │
│  │   └─────────────┘       └─────────────┘           │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### MCP構成

```
┌─────────────────────────────────────────────────────────┐
│                     EC2 (テスト実行用)                   │
│                                                          │
│  ┌────────────────────────────────────────────────────┐ │
│  │                    Claude CLI                       │ │
│  │                                                     │ │
│  │  ┌─────────────────┐    ┌─────────────────┐       │ │
│  │  │  BFF API MCP    │    │  Postgres MCP   │       │ │
│  │  │ (FastMCP +      │    │(mcp-server-     │       │ │
│  │  │  OpenAPI)       │    │     postgres)   │       │ │
│  │  └────────┬────────┘    └────────┬────────┘       │ │
│  │           │                      │                 │ │
│  └───────────┼──────────────────────┼─────────────────┘ │
│              │                      │                   │
└──────────────┼──────────────────────┼───────────────────┘
               │                      │
               ▼                      ▼
        ┌──────────────┐       ┌──────────────┐
        │     BFF      │       │    Aurora    │
        │ (Fargate)    │       │  PostgreSQL  │
        └──────────────┘       └──────────────┘
```

### BFF API MCP Server

OpenAPI仕様（`openapi/bff.yaml`）から自動生成されるMCPサーバーです。
FastMCPの`from_openapi`機能を使用しており、APIが追加・変更された場合は
OpenAPI仕様を更新するだけでMCPツールも自動的に更新されます。

#### セットアップ

```bash
cd mcp
pip install -e .
```

#### 提供ツール（OpenAPIのoperationIdから自動生成）

| ツール名 | 説明 |
|---------|------|
| `getUsers` | 全ユーザーを取得 |
| `createUser` | 新しいユーザーを作成 |
| `getUserById` | IDでユーザーを取得 |
| `updateUser` | ユーザー情報を更新 |
| `deleteUser` | ユーザーを削除 |

#### 環境変数

| 変数名 | デフォルト値 | 説明 |
|--------|-------------|------|
| `BFF_BASE_URL` | `http://localhost:8088` | BFF APIのベースURL |

#### 運用フロー

1. **APIの追加・変更時**: `openapi/bff.yaml`を更新
2. **MCPサーバー再起動**: Claude Codeを再起動
3. **新しいツールが利用可能に**


## フォルダ構成

```
.
├── .env.example             # 環境変数テンプレート（.envにコピーして使用）
├── .mcp.json.template       # MCP設定テンプレート（.mcp.jsonにコピーして使用）
├── .claude/commands/        # Claudeコマンド
│   ├── test.md              # /test - テスト実行
│   └── test-create.md       # /test-create - テスト項目書作成
├── docs/                    # フォーマット・ガイドライン（テンプレート）
│   ├── test-spec-guidelines.md   # テスト項目書作成の観点
│   ├── test-spec-sample.md       # テスト項目書のサンプル
│   └── test-result-sample.md     # テスト結果のサンプル
├── mcp/                     # BFF API MCPサーバー（FastMCP + OpenAPI）
│   ├── pyproject.toml            # Pythonパッケージ設定
│   └── bff_mcp/server.py         # MCPサーバー本体
├── openapi/                 # OpenAPI仕様
│   └── bff.yaml                  # BFF APIの仕様（MCPツール自動生成元）
├── test-specs/              # 生成されたテスト仕様書（1エンドポイント1ファイル）
│   ├── test-spec-users-index.md    # GET /api/users
│   ├── test-spec-users-store.md    # POST /api/users
│   ├── test-spec-users-show.md     # GET /api/users/{id}
│   ├── test-spec-users-update.md   # PUT /api/users/{id}
│   └── test-spec-users-destroy.md  # DELETE /api/users/{id}
├── test-results/            # テスト結果の出力先
├── app/                     # Laravelアプリケーション
└── infra/                   # CDKインフラコード
```

## テストの流れ

```
1. テスト項目書を作成
   /test-create /api/users
        │
        ├── docs/test-spec-guidelines.md を参照（観点）
        ├── docs/test-spec-sample.md を参照（フォーマット）
        ├── ソースコード（Controller, FormRequest等）を分析
        │
        ▼
   test-specs/ に1エンドポイント1ファイルで生成される
        ├── test-spec-users-index.md    # GET /api/users
        ├── test-spec-users-store.md    # POST /api/users
        ├── test-spec-users-show.md     # GET /api/users/{id}
        ├── test-spec-users-update.md   # PUT /api/users/{id}
        └── test-spec-users-destroy.md  # DELETE /api/users/{id}

2. テストを実行
   /test test-specs/test-spec-users-store.md
        │
        ├── docs/test-result-sample.md を参照（フォーマット）
        ├── bff-api MCP で API リクエスト
        ├── postgres MCP で DB 操作・確認
        │
        ▼
   test-results/result-YYYYMMDD-HHMMSS.md が生成される
```

## 使い方

### 0. MCP利用の準備

```bash
# Postgres MCP
pipx install postgres-mcp

# BFF API MCP（FastMCP）
cd mcp
pip install -e .
```

### 1. インフラのデプロイ（初回）

初回デプロイはECRリポジトリ作成後にイメージをpushする必要があるため、2段階で行います。

```bash
cd infra
npm install

# 1回目: ECRリポジトリ作成まで（ECSサービスでイメージ待ちになる）
npx cdk deploy
# → ECRリポジトリが作成されたら Ctrl+C で中断してOK
```

### 2. Dockerイメージのビルド＆プッシュ

```bash
# ECRリポジトリの確認
aws ecr describe-repositories --repository-names test-automation-app

# ECR URIの取得
aws ecr describe-repositories --repository-names test-automation-app \
  --query 'repositories[0].repositoryUri' --output text
# 出力例: 123456789012.dkr.ecr.ap-northeast-1.amazonaws.com/test-automation-app

cd app

# ECRログイン
aws ecr get-login-password --region ap-northeast-1 | \
  docker login --username AWS --password-stdin <account-id>.dkr.ecr.ap-northeast-1.amazonaws.com

# ビルド＆プッシュ（FargateはAMD64なのでplatform指定必須）
docker build --platform linux/amd64 -t test-automation-app .
docker tag test-automation-app:latest <ecr-uri>:latest
docker push <ecr-uri>:latest

# pushできたか確認
aws ecr list-images --repository-name test-automation-app --query 'imageIds[*]' --output table
```

#### ECSの状態確認

```bash
# サービスの状態確認
aws ecs describe-services --cluster test-automation-cluster \
  --services bff-service backend-service \
  --query 'services[*].{name:serviceName,desired:desiredCount,running:runningCount,status:status}' \
  --output table

# タスク一覧
aws ecs list-tasks --cluster test-automation-cluster --output text

# タスクの詳細確認（タスクARNを指定）
aws ecs describe-tasks --cluster test-automation-cluster \
  --tasks <task-arn> \
  --query 'tasks[*].{status:lastStatus,health:healthStatus,reason:stoppedReason}' \
  --output table
```

> **備考**: 初回デプロイ時、ECSはイメージがない状態でpull失敗を繰り返すとバックオフ（リトライ間隔が徐々に長くなる）する。そのため、イメージをpushしてもすぐにタスクが起動しないことがある。その場合は手動で再デプロイをトリガーする：
> ```bash
> aws ecs list-services --cluster test-automation-cluster --query 'serviceArns[*]' --output text
> aws ecs update-service --cluster test-automation-cluster --service bff-service --force-new-deployment
> aws ecs update-service --cluster test-automation-cluster --service backend-service --force-new-deployment
> ```

### 3. インフラのデプロイ（完了）

```bash
cd infra

# 2回目: イメージがあるのでECSサービスが正常に起動
npx cdk deploy
```

### 4. カスタムコマンドをS3経由でEC2に送る

```bash
# CDK OutputsからS3バケット名を確認
# TransferBucketName = test-automation-transfer-<account-id>

# ローカルからS3へアップロード（カスタムコマンド）
aws s3 cp .claude/ s3://test-automation-transfer-<account-id>/.claude/ --recursive

# MCP設定テンプレートをアップロード
aws s3 cp .mcp.json.template s3://test-automation-transfer-<account-id>/.mcp.json.template

# テスト項目書もアップロード
aws s3 cp docs/ s3://test-automation-transfer-<account-id>/docs/ --recursive
```

### 5. EC2への接続＆環境設定

```bash
# SSMで接続
aws ssm start-session --target <instance-id>

# ssm-userに切り替え
sudo su - ssm-user
cd ~

# S3から.claudeフォルダをダウンロード（カスタムコマンド）
aws s3 cp s3://test-automation-transfer-<account-id>/.claude/ ~/.claude/ --recursive

# S3からMCP設定テンプレートをダウンロード
aws s3 cp s3://test-automation-transfer-<account-id>/.mcp.json.template ./.mcp.json.template

# .mcp.json.templateから.mcp.jsonを作成
cp .mcp.json.template .mcp.json

# S3からテスト項目書をダウンロード
aws s3 cp s3://test-automation-transfer-<account-id>/docs/ ~/docs/ --recursive
```

#### 5.1 Aurora認証情報の取得

```bash
# Secrets ManagerからAuroraの認証情報を取得
aws secretsmanager get-secret-value \
  --secret-id test-automation/aurora-credentials \
  --query SecretString --output text | jq .

# 出力例:
# {
#   "username": "testadmin",
#   "password": "xxxxxxxx",
#   "host": "infrastack-auroracluster-xxxxx.cluster-xxxxx.ap-northeast-1.rds.amazonaws.com",
#   "port": 5432,
#   "dbname": "testdb"
# }
```

#### 5.2 Anthropic APIキーの設定

```bash
cp /home/ssm-user/.env.template /home/ssm-user/.env
vi /home/ssm-user/.env
# ANTHROPIC_API_KEY=sk-ant-xxxxx を設定

source /home/ssm-user/.env
```

#### 5.3 MCP設定

```bash
vi .mcp.json
```

以下の値を実際の値に置換：
- `BFF_BASE_URL` → BFF APIのエンドポイント（テスト環境: `http://bff.test.local`）
- `DATABASE_URI` → Secrets Managerから取得した認証情報でPostgreSQL接続文字列を構築

```json
{
  "mcpServers": {
    "bff-api": {
      "command": "python3",
      "args": ["-m", "bff_mcp.server"],
      "env": {
        "BFF_BASE_URL": "http://bff.test.local"
      }
    },
    "postgres": {
      "command": "postgres-mcp",
      "args": ["--access-mode=unrestricted"],
      "env": {
        "DATABASE_URI": "postgresql://testadmin:実際のパスワード@実際のホスト:5432/testdb"
      }
    }
  }
}
```

### 6. テスト実行

```bash
# EC2上でClaude CLIを起動
claude
```

#### テスト項目書の作成

```bash
# エンドポイントを指定してテスト項目書を自動生成
/test-create /api/users
```

- `docs/test-spec-guidelines.md` の観点に従って作成
- ソースコード（Controller, FormRequest, Model）を分析
- 正常系・異常系・境界値のテストケースを網羅
- **1エンドポイント1ファイル** で出力（コンフリクト回避・レビューしやすさのため）
- 出力先: `test-specs/test-spec-{resource}-{action}.md`

#### テストの実行

```bash
# 特定のテスト項目書を指定して実行
/test test-specs/test-spec-users-store.md
```

このコマンドは以下を強制します：
- APIリクエスト → `bff-api` MCPを使用
- DB操作 → `postgres` MCPを使用

テスト結果は `test-results/result-YYYYMMDD-HHMMSS.md` に出力されます。

### 7. テスト結果の取得

```bash
# EC2上でテスト結果をS3にアップロード
aws s3 cp ~/test-results/ s3://test-automation-transfer-<account-id>/results/ --recursive

# ローカルでS3からダウンロード
aws s3 cp s3://test-automation-transfer-<account-id>/results/ ./test-results/ --recursive
```

## コスト概算（月額）

| リソース | 費用 | 備考 |
|---------|------|------|
| NAT Gateway | ~$45 | 不使用時はEC2停止で節約 |
| Aurora Serverless v2 | ~$30 | 最小0.5 ACU |
| Fargate (BFF + Backend) | ~$20 | 0.25 vCPU x 2 |
| EC2 (t3.medium) | ~$30 | 停止時は課金なし |
| ECR | ~$1 | イメージ保存 |
| **合計** | **~$126** | 常時稼働の場合 |

※ テスト実行時のみ起動する運用で大幅削減可能

## FastMCPについて

### FastMCPとは

[FastMCP](https://github.com/jlowin/fastmcp)は、PythonでMCP（Model Context Protocol）サーバーを簡単に構築するためのフレームワークです。

### 主な特徴

- **シンプルなAPI**: デコレータベースでツールを定義
- **OpenAPI連携**: `from_openapi()`でOpenAPI仕様から自動的にMCPツールを生成
- **型安全**: Pydanticによる自動バリデーション

### 本プロジェクトでの使い方

```python
from fastmcp import FastMCP
import httpx
import yaml

# OpenAPI仕様を読み込み
with open("openapi/bff.yaml") as f:
    openapi_spec = yaml.safe_load(f)

# HTTPクライアント
client = httpx.AsyncClient(base_url="http://localhost:8088")

# OpenAPI仕様からMCPサーバーを自動生成
mcp = FastMCP.from_openapi(
    openapi_spec=openapi_spec,
    client=client,
    name="bff-api",
)

mcp.run()
```

これだけで、OpenAPIの各エンドポイント（`operationId`）がMCPツールとして自動生成されます。

| OpenAPI | MCP |
|---------|-----|
| `operationId` | ツール名 |
| `description` | ツールの説明 |
| `requestBody` / `parameters` | ツールのパラメータ |
| `type`, `format`, `required` | バリデーションルール |

### 参考リンク

- [FastMCP公式ドキュメント](https://gofastmcp.com)
- [MCP仕様](https://modelcontextprotocol.io)
