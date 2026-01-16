# テスト項目書: PUT /api/users/{id}（ユーザー更新）

## 共通設定
- BFFエンドポイント: http://bff.test.local
- バックエンドエンドポイント: http://backend.test.local

## エンドポイント情報
| 項目 | 値 |
|------|-----|
| メソッド | PUT |
| パス | /api/users/{id} |
| コントローラー | UserController@update |
| FormRequest | UpdateUserRequest |
| 認証 | なし |

## パスパラメータ
| パラメータ | 型 | 説明 |
|-----------|-----|------|
| id | int | ユーザーID |

## バリデーションルール
| フィールド | ルール | エラーメッセージ |
|-----------|--------|-----------------|
| name | required, string, max:255 | 名前は必須です / 名前は255文字以内で入力してください |
| email | required, email, max:255, unique:users,email (自分自身を除外) | メールアドレスは必須です / 有効なメールアドレスを入力してください / メールアドレスは255文字以内で入力してください / このメールアドレスは既に登録されています |

---

# 正常系テスト

## TEST-001: ユーザー更新（正常系 - 全項目更新）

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
  "email": "jiro@example.com",
  "created_at": "(タイムスタンプ)",
  "updated_at": "(タイムスタンプ - 更新後)"
}
```
- DB確認: usersテーブルのid=1のレコードが更新されている

```sql
SELECT * FROM users WHERE id = 1;
-- name='田中次郎', email='jiro@example.com' に更新されている
```

---

## TEST-002: ユーザー更新（正常系 - 同じメールアドレスで更新）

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
  "email": "tanaka@example.com"
}
```

### 期待値
- ステータスコード: 200
- レスポンスボディ: 名前のみ更新されている
- 備考: 自分自身のメールアドレスは重複エラーにならない（unique制約でignore）
- DB確認: name='田中次郎', email='tanaka@example.com'

---

# 異常系テスト - 存在チェック

## TEST-101: ユーザー更新（異常系 - 存在しないID）

### 事前条件
- usersテーブルを空にする

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: PUT
- パス: /api/users/999
- ボディ:
```json
{
  "name": "田中太郎",
  "email": "tanaka@example.com"
}
```

### 期待値
- ステータスコード: 404
- レスポンスボディ:
```json
{
  "message": "ユーザーが見つかりません"
}
```

---

# 異常系テスト - バリデーション（name）

## TEST-111: ユーザー更新（異常系 - nameが空文字）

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
  "name": "",
  "email": "tanaka@example.com"
}
```

### 期待値
- ステータスコード: 422
- レスポンスボディ:
```json
{
  "message": "...",
  "errors": {
    "name": ["名前は必須です"]
  }
}
```
- DB確認: id=1のレコードが変更されていない

---

## TEST-112: ユーザー更新（異常系 - nameがnull）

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
  "name": null,
  "email": "tanaka@example.com"
}
```

### 期待値
- ステータスコード: 422
- レスポンスボディ:
```json
{
  "message": "...",
  "errors": {
    "name": ["名前は必須です"]
  }
}
```

---

## TEST-113: ユーザー更新（異常系 - nameキーなし）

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
  "email": "tanaka@example.com"
}
```

### 期待値
- ステータスコード: 422
- レスポンスボディ:
```json
{
  "message": "...",
  "errors": {
    "name": ["名前は必須です"]
  }
}
```

---

# 異常系テスト - バリデーション（email）

## TEST-121: ユーザー更新（異常系 - emailが空文字）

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
  "name": "田中太郎",
  "email": ""
}
```

### 期待値
- ステータスコード: 422
- レスポンスボディ:
```json
{
  "message": "...",
  "errors": {
    "email": ["メールアドレスは必須です"]
  }
}
```

---

## TEST-122: ユーザー更新（異常系 - emailがnull）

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
  "name": "田中太郎",
  "email": null
}
```

### 期待値
- ステータスコード: 422
- レスポンスボディ:
```json
{
  "message": "...",
  "errors": {
    "email": ["メールアドレスは必須です"]
  }
}
```

---

## TEST-123: ユーザー更新（異常系 - email形式不正）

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
  "name": "田中太郎",
  "email": "invalid-email"
}
```

### 期待値
- ステータスコード: 422
- レスポンスボディ:
```json
{
  "message": "...",
  "errors": {
    "email": ["有効なメールアドレスを入力してください"]
  }
}
```

---

## TEST-124: ユーザー更新（異常系 - 他ユーザーのemailと重複）

### 事前条件
- usersテーブルを空にする
- 更新対象のユーザーと、別のメールアドレスを持つユーザーを登録する

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
INSERT INTO users (id, name, email, created_at, updated_at) VALUES
  (1, '田中太郎', 'tanaka@example.com', NOW(), NOW()),
  (2, '山田花子', 'yamada@example.com', NOW(), NOW());
```

### リクエスト
- メソッド: PUT
- パス: /api/users/1
- ボディ:
```json
{
  "name": "田中太郎",
  "email": "yamada@example.com"
}
```

### 期待値
- ステータスコード: 422
- レスポンスボディ:
```json
{
  "message": "...",
  "errors": {
    "email": ["このメールアドレスは既に登録されています"]
  }
}
```
- DB確認: id=1のレコードが更新されていない

---

# 異常系テスト - 複数フィールドエラー

## TEST-131: ユーザー更新（異常系 - 複数フィールドエラー）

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
  "name": "",
  "email": "invalid"
}
```

### 期待値
- ステータスコード: 422
- レスポンスボディ:
```json
{
  "message": "...",
  "errors": {
    "name": ["名前は必須です"],
    "email": ["有効なメールアドレスを入力してください"]
  }
}
```

---

# 境界値テスト

## TEST-201: ユーザー更新（境界値 - name255文字 - 正常）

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
  "name": "あああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああ",
  "email": "tanaka@example.com"
}
```
- 備考: nameは255文字（境界値）

### 期待値
- ステータスコード: 200
- レスポンスボディ: 更新されたユーザー情報

---

## TEST-202: ユーザー更新（境界値 - name256文字 - エラー）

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
  "name": "ああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああ",
  "email": "tanaka@example.com"
}
```
- 備考: nameは256文字（境界値超過）

### 期待値
- ステータスコード: 422
- レスポンスボディ:
```json
{
  "message": "...",
  "errors": {
    "name": ["名前は255文字以内で入力してください"]
  }
}
```

---

## TEST-203: ユーザー更新（境界値 - email255文字 - 正常）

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
  "name": "田中太郎",
  "email": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@example.com"
}
```
- 備考: emailは255文字（境界値）

### 期待値
- ステータスコード: 200
- レスポンスボディ: 更新されたユーザー情報

---

## TEST-204: ユーザー更新（境界値 - email256文字 - エラー）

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
  "name": "田中太郎",
  "email": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@example.com"
}
```
- 備考: emailは256文字（境界値超過）

### 期待値
- ステータスコード: 422
- レスポンスボディ:
```json
{
  "message": "...",
  "errors": {
    "email": ["メールアドレスは255文字以内で入力してください"]
  }
}
```
