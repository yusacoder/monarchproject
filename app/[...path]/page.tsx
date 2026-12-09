import Platform from "../../components/Platform";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

type Props = {
    params: Promise<{
        path: string[];
    }>;
};

export async function generateMetadata({
    params
}: Props): Promise<Metadata> {

    const { path } = await params;

    const privatePages = [
        "owner",
        "admin",
        "hesap",
        "basvurularim",
        "bildirimler",
        "gecmis",
        "favoriler"
    ];

    if (privatePages.includes(path[0])) {
        return {
            robots: {
                index: false,
                follow: false
            }
        };
    }

    return {};
}

export default async function Page({ params }: Props) {

    const { path } = await params;

    const isAdminPage = ["admin", "owner"].includes(path[0]);

    if (isAdminPage) {

        const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

        if (!url || !key) {
            return (
                <main className="container">
                    <h1>Yapılandırma gerekli</h1>
                    <p>Supabase bağlantısı henüz kurulmadı.</p>
                </main>
            );
        }

        const cookieStore = await cookies();

        const supabase = createServerClient(url, key, {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll() {}
            }
        });

        const {
            data: { user }
        } = await supabase.auth.getUser();

        if (!user) {
            redirect("/giris");
        }

        const { data: staff } = await supabase
            .from("staff")
            .select("owner")
            .eq("user_id", user.id)
            .maybeSingle();

        if (!staff || (path[0] === "owner" && !staff.owner)) {
            return (
                <main className="container">
                    <h1>Erişim reddedildi</h1>
                    <p>Bu sayfaya erişim yetkiniz bulunmuyor.</p>
                </main>
            );
        }
    }

    return <Platform path={path} />;
}
