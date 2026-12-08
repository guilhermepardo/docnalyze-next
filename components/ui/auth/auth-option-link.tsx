import Link from "next/link";

export default function AuthOptionLink({ text = '', linkText, href }: { text: string, linkText: string, href: string }) {

    return (
        <p>
            {text && `${text} `}
            <Link href={href} className="p-[3px] text-primary transition-all duration-400 hover:bg-primary/20">
                {linkText}
            </Link>
        </p>
    );

}
