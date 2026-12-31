async function testSupabaseConnection() {
    try {
        const { data, error } = await supabaseClient
            .from("village_info")
            .select("*");

        if (error) {
            console.error("Supabase connection failed:", error);
            return;
        }

        console.log("Supabase database query successful!");
        console.log(data);

    } catch (err) {
        console.error("Unexpected error:", err);
    }
}

testSupabaseConnection();
