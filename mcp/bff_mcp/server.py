"""BFF MCP Server - FastMCP server generated from OpenAPI specification."""

import json
import os
from pathlib import Path

import httpx
import yaml
from dotenv import load_dotenv
from fastmcp import FastMCP

# プロジェクトルートの.envを読み込む
PROJECT_ROOT = Path(__file__).parent.parent.parent
load_dotenv(PROJECT_ROOT / ".env")

# OpenAPI仕様ファイルのパス
OPENAPI_SPEC_PATH = PROJECT_ROOT / "openapi" / "bff.yaml"

# ベースURL（環境変数で上書き可能）
# ローカル開発: http://localhost:8088
# テスト環境: http://bff.test.local
BASE_URL = os.environ.get("BFF_BASE_URL", "http://localhost:8088")

# OpenAPI仕様を読み込む
with open(OPENAPI_SPEC_PATH) as f:
    openapi_spec = yaml.safe_load(f)

# HTTPクライアント
client = httpx.AsyncClient(base_url=BASE_URL, timeout=30.0)

# OpenAPI仕様からMCPサーバーを自動生成
mcp = FastMCP.from_openapi(
    openapi_spec=openapi_spec,
    client=client,
    name="bff-api",
)


@mcp.tool()
async def raw_request(
    method: str,
    path: str,
    body: str | None = None,
) -> str:
    """
    任意のHTTPリクエストを送信する（テスト用）。

    OpenAPI定義の制約を受けずに、任意のJSONボディを送信できます。
    バリデーションテスト（null値、必須フィールド欠落など）に使用してください。

    Args:
        method: HTTPメソッド（GET, POST, PUT, DELETE など）
        path: リクエストパス（例: /api/users）
        body: リクエストボディ（JSON文字列、省略可能）

    Returns:
        レスポンス情報（ステータスコード、ヘッダー、ボディ）
    """
    headers = {"Content-Type": "application/json"} if body else {}

    # JSONボディをパース（文字列のまま送信するため）
    json_body = None
    if body:
        try:
            json_body = json.loads(body)
        except json.JSONDecodeError as e:
            return json.dumps({"error": f"Invalid JSON: {e}"}, ensure_ascii=False)

    response = await client.request(
        method=method.upper(),
        url=path,
        json=json_body,
        headers=headers,
    )

    return json.dumps(
        {
            "status_code": response.status_code,
            "headers": dict(response.headers),
            "body": response.json() if response.content else None,
        },
        ensure_ascii=False,
        indent=2,
    )


def main():
    """MCPサーバーを起動する"""
    mcp.run()


if __name__ == "__main__":
    main()
