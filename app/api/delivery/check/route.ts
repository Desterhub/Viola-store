import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  try {
    const { pincode } = await req.json();

    if (!pincode || !/^\d{6}$/.test(pincode)) {
      return NextResponse.json(
        { serviceable: false, message: "Please enter a valid 6-digit Indian pincode" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    try {
      const { data: pinData } = await supabase
        .from("pincodes")
        .select("pincode, zone, eta_days, is_serviceable")
        .eq("pincode", pincode)
        .maybeSingle();

      if (pinData) {
        if (!pinData.is_serviceable) {
          return NextResponse.json({
            serviceable: false,
            message: "Delivery is currently unavailable for this pincode.",
          });
        }

        const date = new Date();
        date.setDate(date.getDate() + (pinData.eta_days || 3));
        const formatted = date.toLocaleDateString("en-IN", {
          weekday: "short",
          day: "numeric",
          month: "short",
        });

        return NextResponse.json({
          serviceable: true,
          eta: `Delivery by ${formatted}`,
          days: pinData.eta_days || 3,
        });
      }
    } catch {
      // Supabase query fallback
    }

    // Default pan-India serviceability rule:
    // Metro pincodes starting with 11, 40, 56, 60, 70 get 2-3 day delivery, others 4-5 days
    const prefix = pincode.substring(0, 2);
    const isMetro = ["11", "40", "56", "60", "70", "50", "38"].includes(prefix);
    const etaDays = isMetro ? 3 : 5;

    const date = new Date();
    date.setDate(date.getDate() + etaDays);
    const formatted = date.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });

    return NextResponse.json({
      serviceable: true,
      eta: `Delivery by ${formatted}`,
      days: etaDays,
    });
  } catch {
    return NextResponse.json(
      { serviceable: false, message: "Error checking delivery availability" },
      { status: 500 }
    );
  }
}
