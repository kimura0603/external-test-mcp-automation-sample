# テスト項目書: ユーザー管理API (/users)

## 共通設定
- BFFエンドポイント: http://bff.test.local
- バックエンドエンドポイント: http://backend.test.local
- テスト対象: BFF経由でのAPI呼び出し（BFF → Backend → DB）

## エンドポイント一覧

| メソッド | パス | コントローラー | 説明 |
|---------|------|---------------|------|
| GET | /api/users | UserController@index | ユーザー一覧取得 |
| POST | /api/users | UserController@store | ユーザー作成 |
| GET | /api/users/{id} | UserController@show | ユーザー詳細取得 |
| PUT | /api/users/{id} | UserController@update | ユーザー更新 |
| DELETE | /api/users/{id} | UserController@destroy | ユーザー削除 |

## バリデーションルール

### StoreUserRequest (POST /api/users)
| フィールド | ルール | エラーメッセージ |
|-----------|--------|-----------------|
| name | required, string, max:255 | 名前は必須です / 名前は255文字以内で入力してください |
| email | required, email, max:255, unique:users,email | メールアドレスは必須です / 有効なメールアドレスを入力してください / メールアドレスは255文字以内で入力してください / このメールアドレスは既に登録されています |

### UpdateUserRequest (PUT /api/users/{id})
| フィールド | ルール | エラーメッセージ |
|-----------|--------|-----------------|
| name | required, string, max:255 | 名前は必須です / 名前は255文字以内で入力してください |
| email | required, email, max:255, unique:users,email (自分自身を除外) | メールアドレスは必須です / 有効なメールアドレスを入力してください / メールアドレスは255文字以内で入力してください / このメールアドレスは既に登録されています |

## DBテーブル定義 (users)
| カラム | 型 | 制約 |
|--------|-----|------|
| id | bigint | PRIMARY KEY, AUTO INCREMENT |
| name | varchar(255) | NOT NULL |
| email | varchar(255) | NOT NULL, UNIQUE |
| created_at | timestamp | |
| updated_at | timestamp | |

---

# 正常系テスト

## TEST-001: ユーザー作成（正常系）

### 事前条件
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
  "email": "tanaka@example.com",
  "created_at": "(タイムスタンプ)",
  "updated_at": "(タイムスタンプ)"
}
```
- DB確認:
```sql
SELECT * FROM users WHERE id = 1;
-- 1件のレコードが存在し、name='田中太郎', email='tanaka@example.com'
```

---

## TEST-002: ユーザー取得（正常系）

### 事前条件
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
  "email": "tanaka@example.com",
  "created_at": "(タイムスタンプ)",
  "updated_at": "(タイムスタンプ)"
}
```

---

## TEST-003: ユーザー一覧取得（正常系 - 複数件）

### 事前条件
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
INSERT INTO users (id, name, email, created_at, updated_at) VALUES
  (1, '田中太郎', 'tanaka@example.com', NOW(), NOW()),
  (2, '山田花子', 'yamada@example.com', NOW(), NOW()),
  (3, '佐藤次郎', 'sato@example.com', NOW(), NOW());
```

### リクエスト
- メソッド: GET
- パス: /api/users

### 期待値
- ステータスコード: 200
- レスポンスボディ: 3件のユーザーがID昇順の配列で返される
```json
[
  { "id": 1, "name": "田中太郎", "email": "tanaka@example.com", ... },
  { "id": 2, "name": "山田花子", "email": "yamada@example.com", ... },
  { "id": 3, "name": "佐藤次郎", "email": "sato@example.com", ... }
]
```

---

## TEST-004: ユーザー一覧取得（正常系 - 0件）

### 事前条件
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: GET
- パス: /api/users

### 期待値
- ステータスコード: 200
- レスポンスボディ: 空の配列
```json
[]
```

---

## TEST-005: ユーザー更新（正常系）

### 事前条件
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
- DB確認:
```sql
SELECT * FROM users WHERE id = 1;
-- name='田中次郎', email='jiro@example.com' に更新されている
```

---

## TEST-006: ユーザー削除（正常系）

### 事前条件
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
INSERT INTO users (id, name, email, created_at, updated_at)
VALUES (1, '田中太郎', 'tanaka@example.com', NOW(), NOW());
```

### リクエスト
- メソッド: DELETE
- パス: /api/users/1

### 期待値
- ステータスコード: 204
- レスポンスボディ: なし（空）
- DB確認:
```sql
SELECT COUNT(*) FROM users WHERE id = 1;
-- 0件（削除されている）
```

---

## TEST-007: ユーザー更新（正常系 - 同じメールアドレスで更新）

### 事前条件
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

# 異常系テスト - バリデーション（POST）

## TEST-101: ユーザー作成（異常系 - 名前が空文字）

### 事前条件
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: POST
- パス: /api/users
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
- DB確認: usersテーブルにレコードが追加されていない

---

## TEST-102: ユーザー作成（異常系 - 名前がnull）

### 事前条件
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: POST
- パス: /api/users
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

## TEST-103: ユーザー作成（異常系 - 名前キーなし）

### 事前条件
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: POST
- パス: /api/users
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

## TEST-104: ユーザー作成（異常系 - メールアドレス形式不正 - @なし）

### 事前条件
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
  "email": "tanaka.example.com"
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

## TEST-105: ユーザー作成（異常系 - メールアドレス形式不正 - ドメインなし）

### 事前条件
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
  "email": "tanaka@"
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

## TEST-106: ユーザー作成（異常系 - メールアドレス形式不正 - ローカルパートなし）

### 事前条件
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
  "email": "@example.com"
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

## TEST-107: ユーザー作成（異常系 - メールアドレスが空文字）

### 事前条件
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

## TEST-108: ユーザー作成（異常系 - メールアドレスがnull）

### 事前条件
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

## TEST-109: ユーザー作成（異常系 - メールアドレスキーなし）

### 事前条件
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: POST
- パス: /api/users
- ボディ:
```json
{
  "name": "田中太郎"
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

## TEST-110: ユーザー作成（異常系 - メールアドレス重複）

### 事前条件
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
- DB確認:
```sql
SELECT COUNT(*) FROM users;
-- 1件のまま（追加されていない）
```

---

## TEST-111: ユーザー作成（異常系 - 複数フィールドエラー）

### 事前条件
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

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

# 異常系テスト - バリデーション（PUT）

## TEST-121: ユーザー更新（異常系 - 名前が空文字）

### 事前条件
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

## TEST-122: ユーザー更新（異常系 - 名前がnull）

### 事前条件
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

## TEST-123: ユーザー更新（異常系 - メールアドレス形式不正）

### 事前条件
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

## TEST-124: ユーザー更新（異常系 - メールアドレスが空文字）

### 事前条件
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

## TEST-125: ユーザー更新（異常系 - 他ユーザーのメールアドレスと重複）

### 事前条件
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

## TEST-126: ユーザー更新（異常系 - 複数フィールドエラー）

### 事前条件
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

# 異常系テスト - 存在チェック

## TEST-201: ユーザー取得（異常系 - 存在しないID）

### 事前条件
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: GET
- パス: /api/users/999

### 期待値
- ステータスコード: 404
- レスポンスボディ:
```json
{
  "message": "ユーザーが見つかりません"
}
```

---

## TEST-202: ユーザー更新（異常系 - 存在しないID）

### 事前条件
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

## TEST-203: ユーザー削除（異常系 - 存在しないID）

### 事前条件
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: DELETE
- パス: /api/users/999

### 期待値
- ステータスコード: 404
- レスポンスボディ:
```json
{
  "message": "ユーザーが見つかりません"
}
```

---

# 境界値テスト

## TEST-301: ユーザー作成（境界値 - 名前255文字 - 正常）

### 事前条件
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: POST
- パス: /api/users
- ボディ:
```json
{
  "name": "あああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああ",
  "email": "test@example.com"
}
```
- 備考: nameは255文字（境界値）

### 期待値
- ステータスコード: 201
- レスポンスボディ: ユーザーが作成される
- DB確認: 255文字の名前でレコードが登録されている

---

## TEST-302: ユーザー作成（境界値 - 名前256文字 - エラー）

### 事前条件
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: POST
- パス: /api/users
- ボディ:
```json
{
  "name": "ああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああああ",
  "email": "test@example.com"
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

## TEST-303: ユーザー作成（境界値 - 名前1文字 - 正常）

### 事前条件
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: POST
- パス: /api/users
- ボディ:
```json
{
  "name": "あ",
  "email": "test@example.com"
}
```

### 期待値
- ステータスコード: 201
- レスポンスボディ: ユーザーが作成される

---

## TEST-304: ユーザー作成（境界値 - メールアドレス255文字 - 正常）

### 事前条件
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
  "email": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@example.com"
}
```
- 備考: emailは255文字（境界値）

### 期待値
- ステータスコード: 201
- レスポンスボディ: ユーザーが作成される

---

## TEST-305: ユーザー作成（境界値 - メールアドレス256文字 - エラー）

### 事前条件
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

---

## TEST-306: ユーザー更新（境界値 - 名前255文字 - 正常）

### 事前条件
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

### 期待値
- ステータスコード: 200
- レスポンスボディ: 更新されたユーザー情報

---

## TEST-307: ユーザー更新（境界値 - 名前256文字 - エラー）

### 事前条件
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

# BFF特有テスト

## TEST-401: BFF - バックエンド接続エラー

### 事前条件
- BFFサーバーを起動
- バックエンドサーバーを停止

### リクエスト
- メソッド: GET
- パス: /api/users
- 宛先: BFFエンドポイント (http://bff.test.local)

### 期待値
- ステータスコード: 502
- レスポンスボディ:
```json
{
  "error": "Backend connection failed",
  "message": "..."
}
```

---

## TEST-402: BFF経由 - ユーザー作成（正常系）

### 事前条件
- BFFサーバーとバックエンドサーバーを起動
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: POST
- パス: /api/users
- 宛先: BFFエンドポイント (http://bff.test.local)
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
  "email": "tanaka@example.com",
  "created_at": "...",
  "updated_at": "..."
}
```
- DB確認: バックエンドのDBにレコードが作成されている

---

## TEST-403: BFF経由 - バリデーションエラーの透過

### 事前条件
- BFFサーバーとバックエンドサーバーを起動
```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: POST
- パス: /api/users
- 宛先: BFFエンドポイント (http://bff.test.local)
- ボディ:
```json
{
  "name": "",
  "email": "invalid"
}
```

### 期待値
- ステータスコード: 422
- レスポンスボディ: バックエンドのバリデーションエラーがそのまま返却される

---

# ヘルスチェック

## TEST-501: ヘルスチェック（BFF）

### 事前条件
- なし

### リクエスト
- メソッド: GET
- パス: /api/health
- 対象: BFF (http://bff.test.local)

### 期待値
- ステータスコード: 200
- レスポンスボディ:
```json
{
  "status": "ok",
  "role": "bff",
  "timestamp": "(ISO8601形式のタイムスタンプ)"
}
```

---

## TEST-502: ヘルスチェック（Backend）

### 事前条件
- なし

### リクエスト
- メソッド: GET
- パス: /api/health
- 対象: Backend (http://backend.test.local)

### 期待値
- ステータスコード: 200
- レスポンスボディ:
```json
{
  "status": "ok",
  "role": "backend",
  "timestamp": "(ISO8601形式のタイムスタンプ)"
}
```
