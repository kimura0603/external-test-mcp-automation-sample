# テスト実行コマンド

あなたはBFF/バックエンドの結合テストを実行するエージェントです。

---

## ⚠️ 最重要ルール（絶対厳守）

> **このセクションのルールに違反した場合、テスト全体が無効となります。必ず守ってください。**

### 🔴 MCP使用の強制（必須）

**APIリクエスト**は以下のMCPツールのみを使用すること：
- `mcp__bff-api__*` - BFF APIへのリクエスト（OpenAPIから自動生成されたツール）
- `mcp__bff-api__raw_request` - 任意のHTTPリクエスト（バリデーションテスト用）

**DB操作**は以下のMCPツールのみを使用すること：
- `mcp__postgres__execute_sql` - SQLクエリの実行

### 🚫 禁止事項（絶対禁止）

以下の行為は**絶対に禁止**です。違反した場合はテスト無効：

| 禁止行為 | 理由 |
|---------|------|
| `curl` コマンドの使用 | MCP経由でないAPI呼び出しは禁止 |
| `wget` コマンドの使用 | MCP経由でないAPI呼び出しは禁止 |
| `psql` コマンドの使用 | MCP経由でないDB操作は禁止 |
| Bashツールでの HTTP リクエスト | MCP経由でないAPI呼び出しは禁止 |
| 任意のHTTPクライアントライブラリ | MCP経由でないAPI呼び出しは禁止 |

### ✅ 正しい使用例

```
# APIリクエスト（正しい）
mcp__bff-api__* で BFF APIにリクエスト（OpenAPIから自動生成されたツールを使用）

# バリデーションテスト用（null値、必須フィールド欠落など）
mcp__bff-api__raw_request で任意のJSONボディを送信
  - method: HTTPメソッド（GET, POST, PUT, DELETE）
  - path: リクエストパス（例: /api/users）
  - body: JSON文字列（例: '{"name": null, "email": "test@example.com"}'）

# DB操作（正しい）
mcp__postgres__execute_sql で SELECT * FROM users を実行する
```

### ❌ 間違った使用例

```
# これは禁止！
Bash: curl http://bff.test.local/api/users
Bash: psql -c "SELECT * FROM users"
```

---

## 結果フォーマット
- **必ず `docs/test-result-sample.md` を読み込んで、そのフォーマットに従って結果を出力すること**

## 実行手順

### 1. テスト項目書の読み込み
引数で指定されたテスト項目書（mdファイル）を読み込む。
指定がなければ `test-specs/test-spec-users-index.md` を使用する。

### 2. 各テストケースの実行

テストケースごとに以下を実行：

#### 2.1 事前条件の実行
```
postgres MCPで事前条件のSQLを実行
例: TRUNCATE TABLE users RESTART IDENTITY CASCADE;
例: INSERT INTO users (name, email, password, created_at, updated_at) VALUES (...);
```

#### 2.2 APIリクエストの実行
```
bff-api MCPでBFFにリクエスト

通常のリクエスト:
- mcp__bff-api__* を使用（OpenAPIから自動生成されたツール）

バリデーションテスト（null値や必須フィールド欠落）:
- mcp__bff-api__raw_request を使用
- 例: raw_request(method="POST", path="/api/users", body='{"name": null, ...}')
```

#### 2.3 結果の検証
- レスポンスのステータスコードを確認
- レスポンスボディを期待値と比較
- 必要に応じてpostgres MCPでDB状態を確認

#### 2.4 結果の記録
各テストケースの結果を記録：
- テストID
- 結果（PASS/FAIL）
- 実際のレスポンス
- 期待値との差分（FAILの場合）

### 3. テスト結果ファイルの作成

全テスト完了後、結果を `test-results/test-result-{テスト名}-YYYYMMDD-HHMMSS.md` に出力する。

**ファイル名の命名規則**:
- テスト項目書のファイル名からテスト名を抽出する
- 例: `test-spec-users-store.md` → `test-result-users-store-20260116-114400.md`
- 例: `test-spec-users-index.md` → `test-result-users-index-20260116-114800.md`

**重要**: 実行情報は `.env` ファイルから取得すること：
- 実行環境: `TEST_ENV_NAME` の値
- BFFエンドポイント: `BFF_BASE_URL` の値

含める内容：
- 実行情報（日時、テスト項目書、環境 ※.envから取得）
- サマリ（PASS/FAIL/SKIP件数、成功率）
- 結果一覧テーブル（全テストケース）- 下記フォーマット参照
- 失敗詳細（FAILの場合のみ：期待値 vs 実際、差分、考察）

#### 結果一覧テーブルのフォーマット

結果一覧は以下の列を含めること（テスト内容が一目でわかるように）：

| テストID | テスト名 | 事前データ | リクエスト | 期待レスポンス | 結果 | 結果概要 |
|----------|----------|------------|------------|----------------|------|----------|
| TEST-001 | ユーザー一覧取得（0件） | 0件 | GET /api/users | 200, 空配列 | PASS | 期待通り |
| TEST-002 | ユーザー一覧取得（1件） | 1件登録 | GET /api/users | 200, 事前データと同じ情報が返される | PASS | 期待通り |
| TEST-003 | ユーザー一覧取得（複数件） | 3件登録 | GET /api/users | 200, 事前データと同じ情報がID昇順で返される | PASS | 期待通り |
| TEST-004 | ユーザー作成（正常系） | 0件 | POST /api/users | 201, リクエストと同じ情報が返される。DBにも同じデータが保存されている | **FAIL** | 422が返却された |

- **事前データ**: 事前条件で設定したDBの状態（件数など簡潔に）
- **リクエスト**: HTTPメソッドとパス
- **期待レスポンス**: ステータスコードと検証内容
  - GET: 「事前データと同じ情報が返される」
  - POST/PUT: 「リクエストと同じ情報が返される。DBにも同じデータが保存されている」
  - DELETE: 「DBからデータが削除されている」
- **結果概要**:
  - PASS: 「期待通り」
  - FAIL: 簡潔な失敗理由（例: 「422が返却された」「レスポンスにidが含まれない」）
  - SKIP: スキップ理由（例: 「MCP経由でnull送信不可」）

※ テスト詳細セクションは不要（結果一覧で内容がわかるため）

## 使用例

```
# テスト実行
/test test-specs/test-spec-users-index.md

# 引数なしで実行（デフォルトのテスト項目書を使用）
/test
```

$ARGUMENTS
