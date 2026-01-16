# TODO

## 1. CDKでインフラ構築

### 1.1 VPC・ネットワーク
- [ ] VPCの作成
- [ ] Public Subnet（NAT Gateway用）
- [ ] Private Subnet（EC2、Fargate、Aurora用）
- [ ] NAT Gatewayの作成
- [ ] Internet Gatewayの作成

### 1.2 テスト実行用EC2
- [ ] EC2インスタンスの作成（Private Subnet内）
- [ ] SSMセッションマネージャー用のIAMロール設定
- [ ] Security Group作成（アウトバウンドのみ: HTTPS、DB接続）

### 1.3 Aurora DB (PostgreSQL)
- [ ] Aurora PostgreSQLクラスターの作成
- [ ] Security Group作成（EC2のSGからの5432ポート許可）
- [ ] テスト用DBユーザーの作成（必要に応じて権限制限）

### 1.4 Fargate (BFF/バックエンド)
- [ ] ECRリポジトリの作成
- [ ] ECSクラスターの作成
- [ ] Service Discovery（Cloud Map）の設定
  - `bff.test.local`
  - `backend.test.local`
- [ ] BFF用Fargateサービスの作成
  - 環境変数: `APP_ROLE=bff`
- [ ] バックエンド用Fargateサービスの作成
  - 環境変数: `APP_ROLE=backend`
- [ ] Security Group作成（VPC内通信許可）

---

## 2. テスト実行用EC2の環境構築（User Dataで自動化）

### 2.1 User Dataスクリプト作成
- [ ] Node.js / npmのインストール
- [ ] Claude CLIのインストール
- [ ] API用MCP（fetch系）のインストール
- [ ] DB用MCP（mcp-server-postgres）のインストール

### 2.2 手動設定（セキュリティ上、User Dataに含めないもの）
- [ ] Anthropic APIキーの設定（環境変数）
- [ ] DB接続情報の設定（ホスト、ポート、ユーザー、パスワード）
- [ ] BFF APIの認証トークン設定

---

## 3. Laravelサンプルアプリの作成

### 3.1 プロジェクト構成
- [ ] Laravel 8プロジェクトの作成
- [ ] Dockerfileの作成
- [ ] docker-compose.yml（ローカル開発用）

### 3.2 BFF/バックエンド切り替え機構
- [ ] 環境変数`APP_ROLE`による切り替えロジック実装
- [ ] BFF用ルート（`routes/bff.php`）
- [ ] バックエンド用ルート（`routes/backend.php`）

### 3.3 サンプルCRUD API実装
- [ ] マイグレーション作成（usersテーブル等）
- [ ] Modelの作成
- [ ] Controllerの作成
- [ ] FormRequest（バリデーション）の作成
- [ ] エンドポイント実装
  - POST /api/users（作成）
  - GET /api/users（一覧）
  - GET /api/users/{id}（取得）
  - PUT /api/users/{id}（更新）
  - DELETE /api/users/{id}（削除）

### 3.4 BFF → バックエンド連携
- [ ] BFFからバックエンドAPIを呼び出すロジック
- [ ] Service Discoveryのエンドポイント（`backend.test.local`）を使用

### 3.5 デプロイ
- [ ] DockerイメージをビルドしてECRにプッシュ
- [ ] Fargateサービスの更新・デプロイ確認

---

## 4. テスト項目書の作成

### 4.1 ソースコード確認
- [ ] `routes/bff.php`、`routes/backend.php`の確認
- [ ] Controllerの確認
- [ ] FormRequest（バリデーション）の確認
- [ ] Modelの確認
- [ ] マイグレーションの確認

### 4.2 テスト項目書作成
- [ ] `docs/test-spec-guidelines.md`の観点に従って作成
- [ ] 正常系テストケース作成
- [ ] 異常系テストケース作成（バリデーション、404、認証）
- [ ] 境界値テストケース作成（必要に応じて）

---

## 5. MCPでテスト実行

### 5.1 テスト環境確認
- [ ] EC2からBFF（`bff.test.local`）への疎通確認
- [ ] EC2からDB（Aurora）への接続確認
- [ ] MCP（API用、DB用）の動作確認

### 5.2 テスト実行
- [ ] テスト項目書を読み込む
- [ ] DB MCPでテストデータを準備
- [ ] API MCPでBFFにリクエスト
- [ ] レスポンス・DB状態を期待値と照合
- [ ] 全テストケースを実行

### 5.3 テスト結果作成
- [ ] テスト結果mdファイルを作成
- [ ] 成功/失敗、エラー内容を記録

---

## 6. （将来）CI/CD連携

### 6.1 GitHub Actions設定
- [ ] 方法選択（SSM Send-Command or Self-hosted Runner）
- [ ] ワークフローファイル作成（`.github/workflows/`）
- [ ] 手動dispatch設定

### 6.2 運用フロー確立
- [ ] EC2起動 → dispatch → テスト実行 → 結果取得 → EC2停止
