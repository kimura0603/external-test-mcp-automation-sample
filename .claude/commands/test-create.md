# テスト項目書作成コマンド

あなたは指定されたエンドポイントのテスト項目書を作成するエージェントです。

## 必須ルール

1. **必ず `docs/test-spec-guidelines.md` を読み込んで、その観点に従うこと**
2. **必ず `docs/test-spec-sample.md` を読み込んで、フォーマットを参考にすること**
3. **ソースコードを確認してテストケースを網羅すること**
4. **1エンドポイント1ファイルで出力すること**（コンフリクト回避・レビューしやすさのため）

## 実行手順

### 1. ガイドラインとサンプルの読み込み
まず以下を読み込む：
- `docs/test-spec-guidelines.md` - テスト観点を把握
- `docs/test-spec-sample.md` - 出力フォーマットを把握

### 2. エンドポイントの特定
引数で指定されたエンドポイント（例: `/api/users`）に関連するソースコードを特定する。

確認するファイル：
- `app/routes/api.php` - ルーティング定義
- `app/app/Http/Controllers/` - コントローラー
- `app/app/Http/Requests/` - バリデーション（FormRequest）
- `app/app/Models/` - モデル
- `app/database/migrations/` - テーブル定義

### 3. ソースコード分析

以下を確認：
- HTTPメソッド（GET/POST/PUT/DELETE）
- バリデーションルール（required, email, max, unique等）
- レスポンス形式
- エラーハンドリング
- DB操作（INSERT/UPDATE/DELETE）

### 4. テストケース作成

`docs/test-spec-guidelines.md` の観点に基づいて以下を作成：

#### 正常系
- 各エンドポイントの基本動作
- 期待するレスポンス
- DB状態の変化

#### 異常系 - バリデーション
FormRequestのルールごとにテストケース作成：
- `required` → 空文字、null、キーなし
- `email` → 不正な形式
- `max:255` → 256文字以上
- `unique` → 重複データ
- etc.

#### 異常系 - 存在チェック
- 存在しないIDでの取得/更新/削除 → 404

#### 境界値
- 文字列の最大長ちょうど
- 数値の最小値・最大値

### 5. テスト項目書の出力

**重要: 1エンドポイント1ファイルで出力する**

出力先: `test-specs/` フォルダ

ファイル命名規則: `test-spec-{resource}-{action}.md`

例: `/api/users` の場合
- `test-specs/test-spec-users-index.md` - GET /api/users（一覧取得）
- `test-specs/test-spec-users-store.md` - POST /api/users（作成）
- `test-specs/test-spec-users-show.md` - GET /api/users/{id}（詳細取得）
- `test-specs/test-spec-users-update.md` - PUT /api/users/{id}（更新）
- `test-specs/test-spec-users-destroy.md` - DELETE /api/users/{id}（削除）

### 6. 各ファイルのフォーマット

`docs/test-spec-sample.md` を参考に：

```markdown
# テスト項目書: {HTTPメソッド} {パス}（{説明}）

## 共通設定
- BFFエンドポイント: http://bff.test.local
- バックエンドエンドポイント: http://backend.test.local

## エンドポイント情報
| 項目 | 値 |
|------|-----|
| メソッド | GET/POST/PUT/DELETE |
| パス | /api/xxx |
| コントローラー | XxxController@action |
| FormRequest | （該当する場合） |
| 認証 | あり/なし |

## バリデーションルール（該当する場合）
| フィールド | ルール | エラーメッセージ |
|-----------|--------|-----------------|
| ... | ... | ... |

---

# 正常系テスト

## TEST-001: {テスト名}

### 事前条件
- {論理的な説明1}
- {論理的な説明2}

```sql
-- DBの準備（上記の論理的説明に対応するSQL）
```

### リクエスト
- メソッド: GET/POST/PUT/DELETE
- パス: /api/xxx
- ボディ:（該当する場合）
```json
{}
```

### 期待値
- ステータスコード: 200/201/204/400/404等
- レスポンスボディ:
```json
{}
```
- DB確認:（該当する場合）
```sql
-- 確認クエリ
```

---

# 異常系テスト - バリデーション（該当する場合）

## TEST-1XX: ...

---

# 異常系テスト - 存在チェック（該当する場合）

## TEST-1XX: ...

---

# 境界値テスト（該当する場合）

## TEST-2XX: ...
```

### 7. 事前条件の書き方（重要）

**事前条件には必ず「論理的な説明」を先に書き、その後にSQLを記述する。**

SQLだけでは何をしているか分かりにくいため、日本語で何をするのかを明記する。

#### 良い例:
```markdown
### 事前条件
- usersテーブルを空にする
- 削除対象のユーザーを1件登録する

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
INSERT INTO users (id, name, email, created_at, updated_at)
VALUES (1, '田中太郎', 'tanaka@example.com', NOW(), NOW());
```
```

#### 悪い例（SQLだけ）:
```markdown
### 事前条件
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
INSERT INTO users (id, name, email, created_at, updated_at)
VALUES (1, '田中太郎', 'tanaka@example.com', NOW(), NOW());
```
```

## 使用例

```
/test-create /api/users
```

出力:
- `test-specs/test-spec-users-index.md`
- `test-specs/test-spec-users-store.md`
- `test-specs/test-spec-users-show.md`
- `test-specs/test-spec-users-update.md`
- `test-specs/test-spec-users-destroy.md`

```
/test-create /api/products
```

出力:
- `test-specs/test-spec-products-index.md`
- `test-specs/test-spec-products-store.md`
- `test-specs/test-spec-products-show.md`
- `test-specs/test-spec-products-update.md`
- `test-specs/test-spec-products-destroy.md`

$ARGUMENTS
