import type { Metadata } from "next";

import { NotesPage } from "@/components/notes/notes-page";

export const metadata: Metadata = { title: "Coach notes" };

const Page = () => <NotesPage />;

export default Page;
