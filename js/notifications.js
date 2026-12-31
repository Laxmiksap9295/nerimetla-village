
// ========================================
// NERIMETLA VILLAGE - NOTIFICATIONS
// ========================================

const notificationBell = document.getElementById("bell");
const notificationCount = document.getElementById("count");
const notificationList = document.getElementById("notes");

let notificationChannel = null;
let currentNotificationUser = null;
let notificationLoading = false;


// ========================================
// LOAD NOTIFICATIONS
// ========================================

async function loadNotifications() {

    if (notificationLoading) return;
    notificationLoading = true;

    try {
        const { data: { user }, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !user) {
            clearNotifications();
            return;
        }

        currentNotificationUser = user.id;

        const { data, error } = await supabaseClient
            .from("notifications")
            .select("id, message, notification_type, is_read, created_at")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(50);

        if (error) {
            console.error("Notification loading failed:", error);
            return;
        }

        renderNotifications(data || []);

    } catch (error) {
        console.error("Notification error:", error);
    } finally {
        notificationLoading = false;
    }
}


// ========================================
// DISPLAY NOTIFICATIONS
// ========================================

function renderNotifications(notifications) {

    if (!notificationCount || !notificationList) return;

    const unreadCount = notifications.filter(
        notification => !notification.is_read
    ).length;

    notificationCount.textContent =
        unreadCount > 0 ? String(unreadCount) : "";

    notificationBell?.setAttribute("aria-label",
        unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
    );

    notificationList.replaceChildren();

    if (notifications.length === 0) {
        const emptyItem = document.createElement("li");
        emptyItem.textContent = "No notifications yet.";
        notificationList.appendChild(emptyItem);
        return;
    }

    notifications.forEach(notification => {

        const item = document.createElement("li");

        item.style.padding = "12px";
        item.style.borderBottom = "1px solid #ddd";
        item.style.cursor = "pointer";

        if (!notification.is_read) {
            item.style.backgroundColor = "#eef6ff";
            item.style.fontWeight = "600";
        }

        const message = document.createElement("div");
        message.textContent = notification.message;

        const details = document.createElement("small");

        const date = notification.created_at
            ? new Date(notification.created_at).toLocaleString()
            : "";

        details.textContent =
            `${notification.notification_type || "General"} • ${date}`;

        details.style.display = "block";
        details.style.marginTop = "6px";
        details.style.color = "#666";
        details.style.fontWeight = "normal";

        const readStatus = document.createElement("small");
        readStatus.textContent = notification.is_read
            ? "Read"
            : "Unread";

        readStatus.style.display = "block";
        readStatus.style.marginTop = "4px";
        readStatus.style.color = notification.is_read
            ? "#777"
            : "#16733b";

        item.append(message, details, readStatus);

        item.addEventListener("click", async () => {

            if (notification.is_read) return;

            const { data: { user } } =
                await supabaseClient.auth.getUser();

            if (!user || user.id !== currentNotificationUser) return;

            const { error } = await supabaseClient
                .from("notifications")
                .update({ is_read: true })
                .eq("id", notification.id)
                .eq("user_id", user.id);

            if (error) {
                console.error("Mark as read failed:", error);
                alert("Unable to mark notification as read.");
                return;
            }

            await loadNotifications();
        });

        notificationList.appendChild(item);
    });
}


// ========================================
// CLEAR NOTIFICATIONS ON LOGOUT
// ========================================

function clearNotifications() {

    currentNotificationUser = null;

    if (notificationCount) {
        notificationCount.textContent = "";
    }

    if (notificationList) {
        notificationList.replaceChildren();
    }

    if (notificationChannel) {
        supabaseClient.removeChannel(notificationChannel);
        notificationChannel = null;
    }
}


// ========================================
// REALTIME NOTIFICATION LISTENER
// ========================================

function subscribeToNotifications(userId) {

    if (notificationChannel) {
        supabaseClient.removeChannel(notificationChannel);
        notificationChannel = null;
    }

    notificationChannel = supabaseClient
        .channel("user-notifications-" + userId)
        .on(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table: "notifications",
                filter: "user_id=eq." + userId
            },
            () => {
                loadNotifications();
            }
        )
        .subscribe((status) => {
            console.log("Notification realtime status:", status);
        });
}


// ========================================
// NOTIFICATION BELL CLICK
// ========================================

if (notificationBell && notificationList) {

    notificationBell.addEventListener("click", async () => {

        const isOpen =
            notificationBell.getAttribute("aria-expanded") === "true";

        notificationBell.setAttribute(
            "aria-expanded",
            String(!isOpen)
        );

        notificationList.hidden = isOpen;

        if (!isOpen) {
            await loadNotifications();
        }
    });
}


// ========================================
// AUTHENTICATION LISTENER
// ========================================

supabaseClient.auth.onAuthStateChange((event, session) => {

    if (session?.user) {

        const userId = session.user.id;

        if (currentNotificationUser !== userId) {
            currentNotificationUser = userId;

            setTimeout(async () => {
                await loadNotifications();
                subscribeToNotifications(userId);
            }, 0);
        }

    } else {
        clearNotifications();

        if (notificationList) {
            notificationList.hidden = true;
        }

        notificationBell?.setAttribute("aria-expanded", "false");
    }
});


// ========================================
// INITIAL LOAD
// ========================================

(async function initializeNotifications() {

    const { data: { user } } =
        await supabaseClient.auth.getUser();

    if (user) {
        currentNotificationUser = user.id;

        await loadNotifications();
        subscribeToNotifications(user.id);
    }

})();
