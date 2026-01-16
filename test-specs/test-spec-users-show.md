# テスト項目書: GET /api/users/{id}（ユーザー詳細取得）

## 共通設定
- BFFエンドポイント: http://bff.test.local
- バックエンドエンドポイント: http://backend.test.local

## エンドポイント情報
| 項目 | 値 |
|------|-----|
| メソッド | GET |
| パス | /api/users/{id} |
| コントローラー | UserController@show |
| 認証 | なし |

## パスパラメータ
| パラメータ | 型 | 説明 |
|-----------|-----|------|
| id | int | ユーザーID |

---

# 正常系テスト

## TEST-001: ユーザー詳細取得（正常系）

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
  "email": "tanaka@example.com",
  "created_at": "(タイムスタンプ)",
  "updated_at": "(タイムスタンプ)"
}
```

---

# 異常系テスト - 存在チェック

## TEST-101: ユーザー詳細取得（異常系 - 存在しないID）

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
- レスポンスボディ:
```json
{
  "message": "ユーザーが見つかりません"
}
```

---

## TEST-102: ユーザー詳細取得（異常系 - 削除済みユーザー）

### 事前条件
- usersテーブルを空にする
- ID=1のユーザーは登録せず、ID=2のユーザーのみ登録する（ID=1は削除済み想定）

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
INSERT INTO users (id, name, email, created_at, updated_at)
VALUES (2, '山田花子', 'yamada@example.com', NOW(), NOW());
```

### リクエスト
- メソッド: GET
- パス: /api/users/1

### 期待値
- ステータスコード: 404
- レスポンスボディ:
```json
{
  "message": "ユーザーが見つかりません"
}
```
