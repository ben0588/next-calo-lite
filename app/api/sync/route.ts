import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  getUserCloudSnapshot,
  saveUserCloudSnapshot,
  deleteUserCloudSnapshot,
  checkSyncRateLimit,
} from "@/lib/dal/sync";

/**
 * GET: 下載使用者的雲端快照
 */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED", message: "請先登入以使用雲端同步功能" }, { status: 401 });
  }

  try {
    const snapshot = await getUserCloudSnapshot(session.user.id);
    return NextResponse.json({ snapshot });
  } catch (error) {
    console.error("[API/Sync] GET Error:", error);
    return NextResponse.json({ error: "DATABASE_ERROR", message: "雲端服務暫時無法連線（本機資料完整保留）" }, { status: 500 });
  }
}

/**
 * POST: 上傳使用者本機快照至雲端（LWW 合併後之備份）
 */
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED", message: "請先登入以使用雲端同步功能" }, { status: 401 });
  }

  // 1. 請求頻率限制
  const rate = await checkSyncRateLimit(session.user.id);
  if (!rate.success) {
    return NextResponse.json(
      {
        error: "RATE_LIMITED",
        message: "同步請求過於頻繁，請稍候重試",
        reset: rate.reset,
      },
      {
        status: 429,
        headers: { "Retry-After": Math.ceil((rate.reset - Date.now()) / 1000).toString() },
      }
    );
  }

  try {
    const body = await req.json();
    const { compressedPayload, entryCount = 0, metricCount = 0, payloadVersion = 2 } = body;

    // 2. 驗證 Payload
    if (!compressedPayload || typeof compressedPayload !== "string") {
      return NextResponse.json({ error: "INVALID_PAYLOAD", message: "資料格式無效" }, { status: 400 });
    }

    // 限制單次壓縮資料上限為 5MB（防範過度膨脹）
    const compressedSize = compressedPayload.length;
    if (compressedSize > 5 * 1024 * 1024) {
      return NextResponse.json({ error: "PAYLOAD_TOO_LARGE", message: "資料體積超過單次上限 5MB" }, { status: 413 });
    }

    // 3. 呼叫 DAL 存入 Redis
    const meta = await saveUserCloudSnapshot(session.user.id, compressedPayload, {
      lastSyncedAt: Date.now(),
      payloadVersion,
      compressedSize,
      entryCount,
      metricCount,
    });

    return NextResponse.json({ success: true, meta });
  } catch (error) {
    console.error("[API/Sync] POST Error:", error);
    return NextResponse.json({ error: "DATABASE_ERROR", message: "雲端儲存暫時無法連線（本機資料完整保留）" }, { status: 500 });
  }
}

/**
 * DELETE: 清空使用者的雲端快照（保留本機 IndexedDB）
 */
export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED", message: "請先登入以執行此操作" }, { status: 401 });
  }

  try {
    await deleteUserCloudSnapshot(session.user.id);
    return NextResponse.json({ success: true, message: "雲端資料已成功抹除" });
  } catch (error) {
    console.error("[API/Sync] DELETE Error:", error);
    return NextResponse.json({ error: "DATABASE_ERROR", message: "刪除雲端快照失敗（本機資料完整保留）" }, { status: 500 });
  }
}