
// ========================================
// LOAD ALL COMPLAINTS
// ========================================

async function loadAllComplaints() {
    const container = document.getElementById("adminlist");

    if (!container) {
        console.error("Admin complaint container not found.");
        return;
    }

    container.textContent = "Loading complaints...";

    const { data, error } = await supabaseClient
        .from("issues")
        .select(`
            id,
            reference_number,
            category_id,
            place,
            description,
            status,
            admin_remarks,
            created_at,
            issue_categories(name),
            profiles(full_name, mobile, email)
        `)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Complaint loading error:", error);
        container.textContent = "Unable to load complaints: " + error.message;
        return;
    }

    if (!data || data.length === 0) {
        container.textContent = "No complaints have been submitted yet.";
        return;
    }

    const table = document.createElement("table");
    table.innerHTML = `
        <thead>
            <tr>
                <th>Reference</th>
                <th>Villager</th>
                <th>Category</th>
                <th>Location</th>
                <th>Description</th>
                <th>Reported Date</th>
                <th>Status</th>
                <th>Admin Remarks</th>
                <th>Action</th>
            </tr>
        </thead>
    `;

    const tbody = document.createElement("tbody");

    data.forEach(issue => {
        const row = document.createElement("tr");

        const profile = Array.isArray(issue.profiles)
            ? issue.profiles[0]
            : issue.profiles;

        const category = Array.isArray(issue.issue_categories)
            ? issue.issue_categories[0]
            : issue.issue_categories;

        const villagerName = profile?.full_name || "N/A";
        const categoryName = category?.name || "N/A";

        const statuses = [
            "New",
            "In progress",
            "Solved",
            "Rejected"
        ];

        const currentStatus = statuses.includes(issue.status)
            ? issue.status
            : "New";

        row.innerHTML = `
            <td></td>
            <td></td>
            <td></td>
            <td></td>
            <td></td>
            <td></td>
            <td>
                <select class="complaint-status">
                    ${statuses.map(status =>
                        `<option value="${status}" ${status === currentStatus ? "selected" : ""}>
                            ${status}
                        </option>`
                    ).join("")}
                </select>
            </td>
            <td>
                <textarea class="admin-remarks"
                    rows="3"
                    maxlength="2000"
                    placeholder="Enter admin response..."></textarea>
            </td>
            <td>
                <button type="button" class="update-complaint">
                    Update
                </button>
            </td>
        `;

        // Use textContent for user-submitted content.
        const cells = row.querySelectorAll("td");

        cells[0].textContent = issue.reference_number || issue.id;
        cells[1].textContent = villagerName;
        cells[2].textContent = categoryName;
        cells[3].textContent = issue.place || "";
        cells[4].textContent = issue.description || "";
        cells[5].textContent = issue.created_at
            ? new Date(issue.created_at).toLocaleString()
            : "N/A";

        row.querySelector(".admin-remarks").value =
            issue.admin_remarks || "";

        const updateButton = row.querySelector(".update-complaint");
        const statusSelect = row.querySelector(".complaint-status");
        const remarksInput = row.querySelector(".admin-remarks");

        updateButton.addEventListener("click", async () => {
            updateButton.disabled = true;
            updateButton.textContent = "Updating...";

            const success = await updateComplaintStatus(
                issue.id,
                statusSelect.value,
                remarksInput.value
            );

            if (success) {
                alert("Complaint updated successfully!");
                await loadAllComplaints();
            } else {
                updateButton.disabled = false;
                updateButton.textContent = "Update";
            }
        });

        tbody.appendChild(row);
    });

    table.appendChild(tbody);

    container.replaceChildren();

    const heading = document.createElement("h2");
    heading.textContent = `Total Complaints: ${data.length}`;

    container.appendChild(heading);
    container.appendChild(table);
}


// ========================================
// UPDATE COMPLAINT STATUS AND REMARKS
// ========================================

async function updateComplaintStatus(issueId, status, remarks) {

    const allowedStatuses = [
        "New",
        "In progress",
        "Solved",
        "Rejected"
    ];

    if (!allowedStatuses.includes(status)) {
        alert("Invalid complaint status.");
        return false;
    }

    const { data, error } = await supabaseClient
        .from("issues")
        .update({
            status: status,
            admin_remarks: remarks.trim(),
            updated_at: new Date().toISOString()
        })
        .eq("id", issueId)
        .select("id")
        .maybeSingle();

    if (error) {
        console.error("Complaint update error:", error);
        alert("Failed to update complaint: " + error.message);
        return false;
    }

    if (!data) {
        alert("No complaint was updated. Please check admin permissions and RLS policies.");
        return false;
    }

    return true;
}


// ========================================
// LOAD REGISTERED USERS
// ========================================

async function loadRegisteredUsers() {

    const { data, error } = await supabaseClient
        .from("profiles")
        .select("id, full_name, mobile, email, role, is_approved")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("User loading error:", error.message);
        return;
    }

    console.table(data);
}


// ========================================
// CHANGE USER ACCESS
// ========================================

async function changeUserAccess(userId, role, approved) {

    const { error } = await supabaseClient.rpc(
        "admin_set_user_access",
        {
            target_user_id: userId,
            new_role: role,
            new_approval: approved
        }
    );

    if (error) {
        alert(error.message);
        return;
    }

    alert("User access updated successfully!");
}
