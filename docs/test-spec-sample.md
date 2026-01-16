# テスト項目書: ユーザー管理API

## 共通設定
- BFFエンドポイント: http://bff.test.local
- 認証: Bearer token（環境変数 `API_TOKEN` を使用）

---

## TEST-001: ユーザー作成（正常系）

### 事前条件
- usersテーブルを空にする

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: POST
- パス: /api/users
- ボディ:
```json
{
  "name": "田中太郎",
  "email": "tanaka@example.com"
}
```

### 期待値
- ステータスコード: 201
- レスポンスボディ:
```json
{
  "id": 1,
  "name": "田中太郎",
  "email": "tanaka@example.com"
}
```
- DB確認: usersテーブルにレコードが1件存在し、name="田中太郎", email="tanaka@example.com"

---

## TEST-002: ユーザー作成（異常系 - バリデーションエラー）

### 事前条件
- なし

### リクエスト
- メソッド: POST
- パス: /api/users
- ボディ:
```json
{
  "name": "",
  "email": "invalid-email"
}
```

### 期待値
- ステータスコード: 422
- レスポンスボディ: エラーメッセージが含まれる
- DB確認: usersテーブルにレコードが追加されていない

---

## TEST-003: ユーザー作成（異常系 - 重複エラー）

### 事前条件
- usersテーブルを空にする
- 同じメールアドレスを持つユーザーを1件登録する

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
INSERT INTO users (id, name, email, created_at, updated_at)
VALUES (1, '既存ユーザー', 'tanaka@example.com', NOW(), NOW());
```

### リクエスト
- メソッド: POST
- パス: /api/users
- ボディ:
```json
{
  "name": "田中太郎",
  "email": "tanaka@example.com"
}
```

### 期待値
- ステータスコード: 409 または 422
- レスポンスボディ: 重複エラーメッセージが含まれる
- DB確認: usersテーブルのレコード数が1件のまま

---

## TEST-004: ユーザー取得（正常系）

### 事前条件
- usersテーブルを空にする
- 取得対象のユーザーを1件登録する

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
INSERT INTO users (id, name, email, created_at, updated_at)
VALUES (1, '田中太郎', 'tanaka@example.com', NOW(), NOW());
```

### リクエスト
- メソッド: GET
- パス: /api/users/1

### 期待値
- ステータスコード: 200
- レスポンスボディ:
```json
{
  "id": 1,
  "name": "田中太郎",
  "email": "tanaka@example.com"
}
```

---

## TEST-005: ユーザー取得（異常系 - 存在しないID）

### 事前条件
- usersテーブルを空にする

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: GET
- パス: /api/users/999

### 期待値
- ステータスコード: 404
- レスポンスボディ: エラーメッセージが含まれる

---

## TEST-006: ユーザー更新（正常系）

### 事前条件
- usersテーブルを空にする
- 更新対象のユーザーを1件登録する

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
INSERT INTO users (id, name, email, created_at, updated_at)
VALUES (1, '田中太郎', 'tanaka@example.com', NOW(), NOW());
```

### リクエスト
- メソッド: PUT
- パス: /api/users/1
- ボディ:
```json
{
  "name": "田中次郎",
  "email": "jiro@example.com"
}
```

### 期待値
- ステータスコード: 200
- レスポンスボディ:
```json
{
  "id": 1,
  "name": "田中次郎",
  "email": "jiro@example.com"
}
```
- DB確認: usersテーブルのid=1のレコードが更新されている

---

## TEST-007: ユーザー削除（正常系）

### 事前条件
- usersテーブルを空にする
- 削除対象のユーザーを1件登録する

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
INSERT INTO users (id, name, email, created_at, updated_at)
VALUES (1, '田中太郎', 'tanaka@example.com', NOW(), NOW());
```

### リクエスト
- メソッド: DELETE
- パス: /api/users/1

### 期待値
- ステータスコード: 204 または 200
- DB確認: usersテーブルからid=1のレコードが削除されている

---

## TEST-008: ユーザー一覧取得（正常系）

### 事前条件
- usersテーブルを空にする
- ユーザーを2件登録する

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
INSERT INTO users (id, name, email, created_at, updated_at) VALUES
  (1, '田中太郎', 'tanaka@example.com', NOW(), NOW()),
  (2, '山田花子', 'yamada@example.com', NOW(), NOW());
```

### リクエスト
- メソッド: GET
- パス: /api/users

### 期待値
- ステータスコード: 200
- レスポンスボディ: 2件のユーザーが配列で返される
