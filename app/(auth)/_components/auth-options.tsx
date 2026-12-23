import LineDivider from "@/components/ui/line-divider";

export default function AuthOptions({children, }: { children: React.ReactNode; }) {

    return (
        <div className="flex flex-col gap-4">

            <LineDivider text="or"/>

            { children }
        </div>
    )

}
