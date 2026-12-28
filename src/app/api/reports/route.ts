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

export async function GET(req: NextRequest) {
  const session = await auth();
  const accessToken = (session as unknown as Record<string, unknown>)?.accessToken as string;
  if (!session?.user || !accessToken) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }

  const month = new URL(req.url).searchParams.get("month") || new Date().toISOString().slice(0, 7);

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

    // Khởi tạo đủ 12 thành viên Kíp 3
    for (const m of KIP3_MEMBERS) ensure(m);

    const inMonth = (dateStr?: string) => !month || (dateStr || "").startsWith(month);

    let totalRecords = 0;
    let totalIdeas = 0;
    let tasksDone = 0;
    let tasksTotal = 0;

    // 1. ACTIVITIES (OPS, UNION, COMP)
    for (const r of activities) {
      if (r[19] === "DELETED" || r[13] !== "APPROVED") continue;
      if (!inMonth(r[2])) continue;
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

    // 2. TRAINING (Cột: B:date | D:member | L:score | M:approval | P:status)
    for (const r of training) {
      if (r[15] === "DELETED" || r[12] !== "APPROVED") continue;
      if (!inMonth(r[1])) continue;
      const member = r[3];
      if (!member) continue;
      const score = Number(r[11] || 0);
      const item = ensure(member);
      item.training += score;
      item.count += 1;
      totalRecords += 1;
    }

    // 3. EQUIPMENT (B:date | F:member | N:score | O:approval | R:status)
    for (const r of equipment) {
      if (r[17] === "DELETED" || r[14] !== "APPROVED") continue;
      if (!inMonth(r[1])) continue;
      const member = r[5];
      if (!member) continue;
      const score = Number(r[13] || 0);
      const item = ensure(member);
      item.equipment += score;
      item.count += 1;
      totalRecords += 1;
    }

    // 4. TASKS (E:assignee | H:due_date | K:status | L:score)
    for (const r of tasks) {
      if (r[10] === "DELETED") continue;
      if (!inMonth(r[7])) continue;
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

    // 5. IDEAS (B:proposer | C:date | K:score | L:approval | O:status)
    for (const r of ideas) {
      if (r[14] === "DELETED") continue;
      if (!inMonth(r[2])) continue;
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

    // 6. REWARDS (C:period_value | K:status)
    const monthRewards = rewards.filter(
      (r) => r[10] === "APPROVED" && (!month || (r[2] || "").startsWith(month))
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