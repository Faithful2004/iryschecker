import { NextResponse } from "next/server";
import Irys from "@irys/sdk";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Initialize Irys with testnet (Ethereum Sepolia)
    const irys = await Irys.init({
      url: process.env.IRYS_NODE_URL!,
      privateKey: process.env.SEPOLIA_PRIVATE_KEY!,
      token: "ethereum",
    });

    const receipt = await irys.upload(JSON.stringify({
      username: body.twitter,
      discordRole: body.discordRoles,
      totalAllocation: body.totalAllocation,
      rank: body.rank,
    }), {
      tags: [{ name: "Content-Type", value: "application/json" }],
    });

    return NextResponse.json({ id: receipt.id });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}