import HeroSection from "./hero-section/page";
import { OriginSection } from "@/components/origin-section/components/OriginSection";
import MyImagesSection from "@/components/my-images-section";
import BestWorkSection from "@/components/best-work-section";
import ContactFooterSection from "@/components/footer-section/App";
import { getProductionSiteUrl } from "@/lib/sitemap/config";

const siteUrl = getProductionSiteUrl();

export const metadata = {
    title: "Anup Rawat | Cinematographer & Director of Photography",
    description:
        "Official portfolio of Anup Rawat — Contemporary Cinematographer & Director of Photography specializing in feature films, commercials, and visual storytelling.",
    keywords: [
        "Anup Rawat",
        "Cinematographer",
        "Director of Photography",
        "Commercial Cinematography",
        "Narrative Film Cinematography",
        "Visual Storytelling",
        "Cinematographer in Dehradun",
        "Cinematographer in Uttarakhand",
    ],
    authors: [{ name: "Anup Rawat", url: siteUrl }],
    creator: "Anup Rawat",
    publisher: "Anup Rawat",
    alternates: {
        canonical: siteUrl,
    },
    openGraph: {
        title: "Anup Rawat | Cinematographer & Director of Photography",
        description:
            "Official portfolio of Anup Rawat — Contemporary Cinematographer & Director of Photography specializing in feature films, commercials, and visual storytelling.",
        url: siteUrl,
        siteName: "Anup Rawat Cinematography",
        type: "profile",
        locale: "en_US",
        images: [
            {
                url: `${siteUrl}/images/anup_portrait.webp`,
                width: 1200,
                height: 630,
                alt: "Anup Rawat — Cinematographer & Director of Photography",
            },
            {
                url: `${siteUrl}/images/ar-logo.webp`,
                width: 1024,
                height: 682,
                alt: "Anup Rawat Logo",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: "Anup Rawat | Cinematographer & Director of Photography",
        description:
            "Contemporary Cinematographer specializing in feature films, commercials, and visual storytelling.",
        images: [`${siteUrl}/images/anup_portrait.webp`],
        creator: "@anuprawat",
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
        },
    },
};

export default function Home() {
    // Structured Data (JSON-LD) for Person & ProfessionalService Schema
    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "Person",
                "@id": `${siteUrl}/#person`,
                name: "Anup Rawat",
                jobTitle: "Cinematographer & Director of Photography",
                description:
                    "Contemporary Cinematographer & Director of Photography specializing in feature films, commercials, and visual storytelling.",
                url: siteUrl,
                image: `${siteUrl}/images/anup_portrait.webp`,
                knowsAbout: [
                    "Cinematography",
                    "Lighting Architecture",
                    "Camera Choreography",
                    "Anamorphic Optics",
                    "Color Grading & ACES",
                    "Digital Cinema Cameras",
                ],
            },
            {
                "@type": "ProfessionalService",
                "@id": `${siteUrl}/#service`,
                name: "Anup Rawat Cinematography",
                description:
                    "Cinematography and Director of Photography services for feature films, commercials, documentaries, and music videos.",
                url: siteUrl,
                logo: `${siteUrl}/images/ar-logo.webp`,
                image: `${siteUrl}/images/anup_portrait.webp`,
                priceRange: "$$$$",
                address: {
                    "@type": "PostalAddress",
                    addressCountry: "IN",
                },
            },
            {
                "@type": "WebSite",
                "@id": `${siteUrl}/#website`,
                url: siteUrl,
                name: "Anup Rawat | Cinematographer",
                publisher: {
                    "@id": `${siteUrl}/#person`,
                },
            },
        ],
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <main className="flex flex-col">
                <HeroSection />
                <section id="about" aria-label="About Anup Rawat">
                    <OriginSection />
                </section>
                <section id="visuals" aria-label="Visual Gallery">
                    <MyImagesSection />
                </section>
                <section id="work" aria-label="Featured Cinematography Work">
                    <BestWorkSection />
                </section>
                <ContactFooterSection />
            </main>
        </>
    );
}
