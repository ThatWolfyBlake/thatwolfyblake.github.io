
(() => {
    const client = window.supabaseClient;
    if (!client) return;

    const TARGET = "wolfy";
    const HEARTBEAT_MS = 30000;
    const ONLINE_WINDOW_MS = 120000;

    let ownerId = null;
    let heartbeatTimer = null;

    async function identifyOwner() {
        const { data: { user }, error } = await client.auth.getUser();
        if (error || !user) return false;

        const { data: isAdmin, error: adminError } =
            await client.rpc("is_wolfy_admin");

        if (adminError || isAdmin !== true) return false;

        ownerId = user.id;
        return true;
    }

    async function heartbeat() {
        if (!ownerId || document.visibilityState !== "visible") return;

        const { data: { session } } = await client.auth.getSession();

        if (!session?.user || session.user.id !== ownerId) {
            stopHeartbeat();
            return;
        }

        const { error } = await client
            .from("site_presence")
            .upsert({
                target: TARGET,
                user_id: ownerId,
                last_seen: new Date().toISOString()
            }, { onConflict: "target" });

        if (error) console.warn("Presence update failed:", error);
    }

    async function startHeartbeat() {
        if (document.visibilityState !== "visible") return;

        if (!ownerId && !(await identifyOwner())) return;

        await heartbeat();

        if (!heartbeatTimer) {
            heartbeatTimer = setInterval(heartbeat, HEARTBEAT_MS);
        }
    }

    function stopHeartbeat() {
        if (heartbeatTimer) {
            clearInterval(heartbeatTimer);
            heartbeatTimer = null;
        }
    }

    async function refreshStatus() {
        const status = document.getElementById("onlineStatus");
        if (!status) return;

        const { data, error } = await client
            .from("site_presence")
            .select("last_seen")
            .eq("target", TARGET)
            .maybeSingle();

        if (error) {
            status.textContent = "Status unavailable";
            return;
        }

        const lastSeen = data?.last_seen
            ? new Date(data.last_seen).getTime()
            : 0;

        const online = lastSeen > 0 &&
            Date.now() - lastSeen < ONLINE_WINDOW_MS;

        status.textContent = online ? "● Online" : "● Offline";
        status.classList.toggle("online", online);
        status.classList.toggle("offline", !online);
    }

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            startHeartbeat();
            refreshStatus();
        } else {
            stopHeartbeat();
        }
    });

    client.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") {
            ownerId = null;
            stopHeartbeat();
        }

        if (event === "SIGNED_IN") {
            ownerId = null;
            setTimeout(startHeartbeat, 0);
        }
    });

    startHeartbeat();

    if (document.getElementById("onlineStatus")) {
        refreshStatus();
        setInterval(refreshStatus, HEARTBEAT_MS);
    }
})();
