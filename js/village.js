
async function loadVillageInformation() {

    const { data, error } = await supabaseClient
        .from("village_info")
        .select("*")
        .order("id");

    if (error) {
        console.error("Village information error:", error.message);
        return;
    }

    console.table(data);

    // Example: display information in your website
    const container = document.getElementById("villageInfo");

    if (!container) return;

    container.innerHTML = data.map(item => `
        <div class="village-info-item">
            <strong>${escapeHtml(item.label)}</strong>
            <span>${escapeHtml(item.value)}</span>
        </div>
    `).join("");
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}
