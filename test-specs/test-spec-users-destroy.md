# テスト項目書: DELETE /api/users/{id}（ユーザー削除）

## 共通設定
- BFFエンドポイント: http://bff.test.local
- バックエンドエンドポイント: http://backend.test.local

## エンドポイント情報
| 項目 | 値 |
|------|-----|
| メソッド | DELETE |
| パス | /api/users/{id} |
| コントローラー | UserController@destroy |
| 認証 | なし |

## パスパラメータ
| パラメータ | 型 | 説明 |
|-----------|-----|------|
| id | int | ユーザーID |

---

# 正常系テスト

## TEST-001: ユーザー削除（正常系）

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
- ステータスコード: 204
- レスポンスボディ: なし（空）
- DB確認: usersテーブルからid=1のレコードが削除されている

```sql
SELECT COUNT(*) FROM users WHERE id = 1;
-- 0件（削除されている）
```

---

## TEST-002: ユーザー削除（正常系 - 他のユーザーに影響しない）

### 事前条件
- usersテーブルを空にする
- 削除対象のユーザーと、削除しないユーザーを登録する

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
INSERT INTO users (id, name, email, created_at, updated_at) VALUES
  (1, '田中太郎', 'tanaka@example.com', NOW(), NOW()),
  (2, '山田花子', 'yamada@example.com', NOW(), NOW());
```

### リクエスト
- メソッド: DELETE
- パス: /api/users/1

### 期待値
- ステータスコード: 204
- レスポンスボディ: なし（空）
- DB確認: id=1のレコードのみ削除され、id=2のレコードは残っている

```sql
SELECT COUNT(*) FROM users;
-- 1件（id=2のみ残っている）

SELECT * FROM users WHERE id = 2;
-- 山田花子のレコードが残っている
```

---

# 異常系テスト - 存在チェック

## TEST-101: ユーザー削除（異常系 - 存在しないID）

### 事前条件
- usersテーブルを空にする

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

## TEST-102: ユーザー削除（異常系 - 既に削除済みのID）

### 事前条件
- usersテーブルを空にする
- ID=1のユーザーは登録せず、ID=2のユーザーのみ登録する（ID=1は削除済み想定）

```sql
TRUNCATE TABLE users RESTART IDENTITY CASCADE;
INSERT INTO users (id, name, email, created_at, updated_at)
VALUES (2, '山田花子', 'yamada@example.com', NOW(), NOW());
```

### リクエスト
- メソッド: DELETE
- パス: /api/users/1

### 期待値
- ステータスコード: 404
- レスポンスボディ:
```json
{
  "message": "ユーザーが見つかりません"
}
```
- DB確認: id=2のレコードは影響を受けていない
