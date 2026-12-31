async function loadNotices() {

    const { data, error } = await supabaseClient
        .from("notices")
        .select("*")
        .eq("is_approved", true)
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error.message);
        return;
    }

    console.table(data);
}
