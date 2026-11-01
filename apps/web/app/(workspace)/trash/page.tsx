import type { Metadata } from "next";

import { TrashPage } from "@/components/trash/trash-page";

export const metadata: Metadata = { title: "Trash" };

const Page = () => <TrashPage />;

export default Page;
