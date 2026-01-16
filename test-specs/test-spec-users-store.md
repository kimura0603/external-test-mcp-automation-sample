# テスト項目書: POST /api/users（ユーザー作成）

## 共通設定
- BFFエンドポイント: http://bff.test.local
- バックエンドエンドポイント: http://backend.test.local

## エンドポイント情報
| 項目 | 値 |
|------|-----|
| メソッド | POST |
| パス | /api/users |
| コントローラー | UserController@store |
| FormRequest | StoreUserRequest |
| 認証 | なし |

## バリデーションルール
| フィールド | ルール | エラーメッセージ |
|-----------|--------|-----------------|
| name | required, string, max:255 | 名前は必須です / 名前は255文字以内で入力してください |
| email | required, email, max:255, unique:users,email | メールアドレスは必須です / 有効なメールアドレスを入力してください / メールアドレスは255文字以内で入力してください / このメールアドレスは既に登録されています |

---

# 正常系テスト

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
  "email": "tanaka@example.com",
  "created_at": "(タイムスタンプ)",
  "updated_at": "(タイムスタンプ)"
}
```
- DB確認: usersテーブルにレコードが1件存在し、name='田中太郎', email='tanaka@example.com'

```sql
SELECT * FROM users WHERE id = 1;
-- 1件のレコードが存在し、name='田中太郎', email='tanaka@example.com'
```

---

# 異常系テスト - バリデーション（name）

## TEST-101: ユーザー作成（異常系 - nameが空文字）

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

## TEST-102: ユーザー作成（異常系 - nameがnull）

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

## TEST-103: ユーザー作成（異常系 - nameキーなし）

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

## TEST-111: ユーザー作成（異常系 - emailが空文字）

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

## TEST-112: ユーザー作成（異常系 - emailがnull）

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

## TEST-113: ユーザー作成（異常系 - emailキーなし）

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

## TEST-114: ユーザー作成（異常系 - email形式不正 - @なし）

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

## TEST-115: ユーザー作成（異常系 - email形式不正 - ドメインなし）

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

## TEST-116: ユーザー作成（異常系 - email形式不正 - ローカルパートなし）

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

## TEST-117: ユーザー作成（異常系 - email重複）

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
- DB確認: usersテーブルのレコード数は1件のまま（追加されていない）

```sql
SELECT COUNT(*) FROM users;
-- 1件のまま（追加されていない）
```

---

# 異常系テスト - 複数フィールドエラー

## TEST-121: ユーザー作成（異常系 - 複数フィールドエラー）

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

# 境界値テスト

## TEST-201: ユーザー作成（境界値 - name255文字 - 正常）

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

## TEST-202: ユーザー作成（境界値 - name256文字 - エラー）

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

## TEST-203: ユーザー作成（境界値 - name1文字 - 正常）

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
  "name": "あ",
  "email": "test@example.com"
}
```

### 期待値
- ステータスコード: 201
- レスポンスボディ: ユーザーが作成される

---

## TEST-204: ユーザー作成（境界値 - email255文字 - 正常）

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
  "email": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@example.com"
}
```
- 備考: emailは255文字（境界値）

### 期待値
- ステータスコード: 201
- レスポンスボディ: ユーザーが作成される

---

## TEST-205: ユーザー作成（境界値 - email256文字 - エラー）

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
