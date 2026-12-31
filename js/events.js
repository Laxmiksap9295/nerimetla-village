async function loadEvents() {

    const { data, error } = await supabaseClient
        .from("events")
        .select("*")
        .eq("is_published", true)
        .order("event_date");

    if (error) {
        console.error(error.message);
        return;
    }

    console.table(data);
}
