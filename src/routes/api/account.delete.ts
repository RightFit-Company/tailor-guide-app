import { createFileRoute } from "@tanstack/react-router";
import { verifyUser } from "@/lib/wardrobe-ai.server";

export const Route = createFileRoute("/api/account/delete")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const userId = await verifyUser(request);
        if (!userId) return new Response("Please sign in", { status: 401 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: subscriptions, error: subscriptionError } = await supabaseAdmin
          .from("subscriptions")
          .select("stripe_subscription_id, environment")
          .eq("user_id", userId)
          .in("status", ["active", "trialing", "past_due"]);
        if (subscriptionError) return new Response("Couldn't delete your account. Please try again.", { status: 500 });
        if (subscriptions?.length) {
          try {
            const { createStripeClient } = await import("@/lib/stripe.server");
            for (const subscription of subscriptions) {
              if (subscription.environment !== "sandbox" && subscription.environment !== "live") continue;
              await createStripeClient(subscription.environment).subscriptions.cancel(subscription.stripe_subscription_id);
            }
          } catch {
            return new Response("Couldn't cancel your subscription. Please try again.", { status: 500 });
          }
        }
        // Remove every file in the user's private folder, then their rows, then the account.
        for (;;) {
          const { data } = await supabaseAdmin.storage.from("wardrobe").list(userId, { limit: 100 });
          if (!data || data.length === 0) break;
          await supabaseAdmin.storage.from("wardrobe").remove(data.map((f) => `${userId}/${f.name}`));
          if (data.length < 100) break;
        }
        await supabaseAdmin.from("wardrobe_items").delete().eq("user_id", userId);
        await supabaseAdmin.from("tryon_usage").delete().eq("user_id", userId);
        await supabaseAdmin.from("subscriptions").delete().eq("user_id", userId);
        await supabaseAdmin.from("body_profiles").delete().eq("user_id", userId);
        const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
        if (error) return new Response("Couldn't delete your account. Please try again.", { status: 500 });
        return Response.json({ ok: true });
      },
    },
  },
});
