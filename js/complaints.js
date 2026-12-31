
// ========================================
// NERIMETLA VILLAGE - COMPLAINT MANAGEMENT
// ========================================


// ========================================
// SUBMIT COMPLAINT TO SUPABASE
// ========================================

async function submitComplaint(categoryName, place, description) {

    // Get logged-in user
    const {
        data: { user },
        error: authError
    } = await supabaseClient.auth.getUser();

    if (authError) throw authError;

    if (!user) {
        throw new Error("Please login first.");
    }

    // Find category ID from database
    const { data: category, error: categoryError } =
        await supabaseClient
            .from("issue_categories")
            .select("id, name")
            .eq("name", categoryName)
            .eq("is_active", true)
            .maybeSingle();

    if (categoryError) throw categoryError;

    if (!category) {
        throw new Error("Invalid or inactive complaint category.");
    }

    // Insert complaint
    const { data, error } = await supabaseClient
        .from("issues")
        .insert({
            user_id: user.id,
            category_id: category.id,
            place: place.trim(),
            description: description.trim()
        })
        .select()
        .single();

    if (error) throw error;

    return data;
}


// ========================================
// COMPLAINT FORM SUBMISSION
// ========================================

function attachComplaintForm() {

    const issueForm = document.getElementById("issue");

    if (!issueForm) {
        console.warn("Complaint form not found.");
        return;
    }

    // Prevent attaching duplicate listeners
    if (issueForm.dataset.handlerAttached === "true") {
        return;
    }

    issueForm.dataset.handlerAttached = "true";

    issueForm.addEventListener("submit", async function(event) {

        // Prevent normal browser GET submission
        event.preventDefault();

        const category = document.getElementById("issue-category");
        const placeInput = issueForm.elements.namedItem("place");
        const descriptionInput = document.getElementById("issue-description");
        const submitButton = issueForm.querySelector('button[type="submit"], button:not([type])');

        const categoryName = category?.value;
        const place = placeInput?.value.trim();
        const description = descriptionInput?.value.trim();

        if (!categoryName || !place || !description) {
            alert("Please fill in all complaint details.");
            return;
        }

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Submitting...";
        }

        try {

            const complaint = await submitComplaint(
                categoryName,
                place,
                description
            );

            alert(
                "Complaint submitted successfully!\nReference: " +
                (complaint.reference_number || complaint.id)
            );

            // Reset only after successful database insertion
            issueForm.reset();

        } catch (error) {

            console.error("Complaint submission error:", error);

            alert(
                "Complaint submission failed:\n" +
                error.message
            );

        } finally {

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = "Report problem";
            }
        }
    });

    console.log("Complaint form connected successfully.");
}


// ========================================
// UPLOAD COMPLAINT ATTACHMENT
// ========================================

async function uploadComplaintFile(issueId, file) {

    const {
        data: { user },
        error: authError
    } = await supabaseClient.auth.getUser();

    if (authError) throw authError;

    if (!user) {
        throw new Error("Please login first.");
    }

    if (!file) {
        throw new Error("Please select a file.");
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

    const filePath =
        `${user.id}/${issueId}/${Date.now()}_${safeName}`;

    const { data, error } = await supabaseClient
        .storage
        .from("issue-attachments")
        .upload(filePath, file, {
            contentType: file.type,
            upsert: false
        });

    if (error) throw error;

    const { error: dbError } = await supabaseClient
        .from("issue_attachments")
        .insert({
            issue_id: issueId,
            file_path: data.path,
            file_name: file.name,
            file_type: file.type,
            uploaded_by: user.id
        });

    if (dbError) throw dbError;

    alert("Complaint attachment uploaded successfully!");

    return data;
}


// ========================================
// INITIALIZE COMPLAINT FORM
// ========================================

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        attachComplaintForm
    );

} else {

    attachComplaintForm();
}
