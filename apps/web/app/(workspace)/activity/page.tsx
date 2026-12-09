import type { Metadata } from "next";

import { ActivityPage } from "@/components/activity/activity-page";

export const metadata: Metadata = { title: "Activity" };

const Page = () => <ActivityPage />;

export default Page;
