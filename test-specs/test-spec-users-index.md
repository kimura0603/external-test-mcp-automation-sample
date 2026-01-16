# テスト項目書: GET /api/users（ユーザー一覧取得）

## エンドポイント情報
| 項目 | 値 |
|------|-----|
| メソッド | GET |
| パス | /api/users |
| コントローラー | UserController@index |
| 認証 | なし |

---

# 正常系テスト

## TEST-001: ユーザー一覧取得（正常系 - 0件）

### 事前条件
- usersテーブルを空にする

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
```

### リクエスト
- メソッド: GET
- パス: /api/users

### 期待値
- ステータスコード: 200
- レスポンスボディ:
```json
[]
```

---

## TEST-002: ユーザー一覧取得（正常系 - 1件）

### 事前条件
- usersテーブルを空にする
- ユーザーを1件登録する

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
INSERT INTO users (id, name, email, created_at, updated_at)
VALUES (1, '田中太郎', 'tanaka@example.com', NOW(), NOW());
```

### リクエスト
- メソッド: GET
- パス: /api/users

### 期待値
- ステータスコード: 200
- レスポンスボディ:
```json
[
  {
    "id": 1,
    "name": "田中太郎",
    "email": "tanaka@example.com",
    "created_at": "(タイムスタンプ)",
    "updated_at": "(タイムスタンプ)"
  }
]
```

---

## TEST-003: ユーザー一覧取得（正常系 - 複数件）

### 事前条件
- usersテーブルを空にする
- ユーザーを3件登録する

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
- 備考: 結果はID昇順でソートされる（`orderBy('id')`）
