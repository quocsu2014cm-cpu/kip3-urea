import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getSheetsClient, SPREADSHEET_ID } from "@/services/google-sheets";

const KIP3_MEMBERS = [
  "Nguyễn Quốc Sự",
  "Phan Văn Hoàng",
  "Lại Văn Chiến",
  "Nguyễn Đức Hiên",
  "Lê Hoàng Lăm",
  "Trần Khánh Ân",
  "Đặng Gia Bảo",
  "Tạ Ngọc Định",
  "Võ Minh Luân",
  "Nguyễn Ngọc Anh",
  "Lương Săn",
  "Huê Hoàng Việt",
];

interface MemberScore {
  member: string;
  ops: number;
  training: number;
  equipment: number;
  tasks: number;
  ideas: number;
  union: number;
  compliance: number;
  total: number;
  count: number;
}

/** Chuẩn hóa chuỗi ngày về dạng "YYYY-MM-DD" */
function toIsoDate(raw?: string): string {
  if (!raw) return "";
  const s = String(raw).trim();
  if (!s) return "";

  const isoFull = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoFull) {
    return `${isoFull[1]}-${isoFull[2].padStart(2, "0")}-${isoFull[3].padStart(2, "0")}`;
  }

  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  }

  return "";
}

/** Chuẩn hóa chuỗi ngày về dạng "YYYY-MM" */
function toYearMonth(raw?: string): string {
  if (!raw) return "";
  const s = String(raw).trim();
  if (!s) return "";

  const isoMatch = s.match(/^(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, "0")}`;
  }

  const dmyMatch = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, "0")}`;
  }

  const myMatch = s.match(/^(\d{1,2})[-/](\d{4})$/);
  if (myMatch) {
    return `${myMatch[2]}-${myMatch[1].padStart(2, "0")}`;
  }

  return "";
}

export async function GET(req: NextRequest) {
  const session = await auth();
  const accessToken = (session as unknown as Record<string, unknown>)?.accessToken as string;
  if (!session?.user || !accessToken) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "1";
  const from = searchParams.get("from")?.trim() || "";
  const to = searchParams.get("to")?.trim() || "";
  const rawMonth = searchParams.get("month")?.trim() || "";

  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const month = !all && !from && !to ? toYearMonth(rawMonth) || defaultMonth : "";

  try {
    const sheets = getSheetsClient(accessToken);
    const batch = await sheets.spreadsheets.values.batchGet({
      spreadsheetId: SPREADSHEET_ID,
      ranges: [
        "ACTIVITIES!A2:T",
        "TRAINING!A2:Q",
        "EQUIPMENT!A2:R",
        "TASKS!A2:P",
        "IDEAS!A2:O",
        "REWARDS!A2:M",
      ],
    });

    const valueRanges = batch.data.valueRanges || [];
    const activities = valueRanges[0]?.values || [];
    const training = valueRanges[1]?.values || [];
    const equipment = valueRanges[2]?.values || [];
    const tasks = valueRanges[3]?.values || [];
    const ideas = valueRanges[4]?.values || [];
    const rewards = valueRanges[5]?.values || [];

    const map = new Map<string, MemberScore>();
    const ensure = (name: string): MemberScore => {
      const key = (name || "").trim();
      if (!map.has(key)) {
        map.set(key, {
          member: key,
          ops: 0,
          training: 0,
          equipment: 0,
          tasks: 0,
          ideas: 0,
          union: 0,
          compliance: 0,
          total: 0,
          count: 0,
        });
      }
      return map.get(key)!;
    };

    for (const m of KIP3_MEMBERS) ensure(m);

    // Kiểm tra bản ghi có nằm trong bộ lọc thời gian không
    const inPeriod = (dateStr?: string) => {
      if (all) return true;
      if (from || to) {
        const d = toIsoDate(dateStr);
        if (!d) return false;
        if (from && d < from) return false;
        if (to && d > to) return false;
        return true;
      }
      return toYearMonth(dateStr) === month;
    };

    // Riêng REWARDS thường lưu dạng YYYY-MM nên kiểm tra theo tháng
    const rewardInPeriod = (periodVal?: string) => {
      if (all) return true;
      const ym = toYearMonth(periodVal);
      if (!ym) return false;
      if (from || to) {
        const fromYm = from ? from.slice(0, 7) : "";
        const toYm = to ? to.slice(0, 7) : "";
        if (fromYm && ym < fromYm) return false;
        if (toYm && ym > toYm) return false;
        return true;
      }
      return ym === month;
    };

    let totalRecords = 0;
    let totalIdeas = 0;
    let tasksDone = 0;
    let tasksTotal = 0;

    // 1. ACTIVITIES (OPS, UNION, COMP)
    for (const r of activities) {
      if (r[19] === "DELETED" || r[13] !== "APPROVED") continue;
      if (!inPeriod(r[2])) continue;
      const member = r[3];
      if (!member) continue;
      const score = Number(r[8] || 0);
      const item = ensure(member);
      if (r[1] === "OPS") item.ops += score;
      else if (r[1] === "UNION") item.union += score;
      else if (r[1] === "COMP") item.compliance += score;
      item.count += 1;
      totalRecords += 1;
    }

    // 2. TRAINING
    for (const r of training) {
      if (r[15] === "DELETED" || r[12] !== "APPROVED") continue;
      if (!inPeriod(r[1])) continue;
      const member = r[3];
      if (!member) continue;
      const score = Number(r[11] || 0);
      const item = ensure(member);
      item.training += score;
      item.count += 1;
      totalRecords += 1;
    }

    // 3. EQUIPMENT
    for (const r of equipment) {
      if (r[17] === "DELETED" || r[14] !== "APPROVED") continue;
      if (!inPeriod(r[1])) continue;
      const member = r[5];
      if (!member) continue;
      const score = Number(r[13] || 0);
      const item = ensure(member);
      item.equipment += score;
      item.count += 1;
      totalRecords += 1;
    }

    // 4. TASKS
    for (const r of tasks) {
      if (r[10] === "DELETED") continue;
      if (!inPeriod(r[7])) continue;
      tasksTotal += 1;
      if (r[10] === "DONE") tasksDone += 1;
      const member = r[4];
      if (!member) continue;
      const score = Number(r[11] || 0);
      const item = ensure(member);
      item.tasks += score;
      item.count += 1;
      totalRecords += 1;
    }

    // 5. IDEAS
    for (const r of ideas) {
      if (r[14] === "DELETED") continue;
      if (!inPeriod(r[2])) continue;
      totalIdeas += 1;
      if (r[11] !== "APPROVED") continue;
      const member = r[1];
      if (!member) continue;
      const score = Number(r[10] || 0);
      const item = ensure(member);
      item.ideas += score;
      item.count += 1;
      totalRecords += 1;
    }

    // 6. REWARDS
    const monthRewards = rewards.filter(
      (r) => r[10] === "APPROVED" && rewardInPeriod(r[2])
    ).length;

    const rankings = Array.from(map.values())
      .map((item) => ({
        ...item,
        total:
          item.ops +
          item.training +
          item.equipment +
          item.tasks +
          item.ideas +
          item.union +
          item.compliance,
      }))
      .sort((a, b) => b.total - a.total);

    const totalTeamScore = rankings.reduce((acc, it) => acc + it.total, 0);

    return NextResponse.json({
      month,
      from,
      to,
      all,
      summary: {
        totalRecords,
        totalTeamScore,
        tasksDone,
        tasksTotal,
        totalIdeas,
        monthRewards,
      },
      rankings,
    });
  } catch (err) {
    console.error("GET /api/reports error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi tổng hợp báo cáo" },
      { status: 500 }
    );
  }
}