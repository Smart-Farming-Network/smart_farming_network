import Image from "next/image";
import Link from "next/link";
import FarmverseApkLink from "@/components/FarmverseApkLink";
import {
    activities, engagementVideo, groupPhoto, implementation, movementAttribution,
    movementEmail, movementTagline, movementTitle, objectives, partnershipAreas,
    trainingAreas, waysToJoin, workshopPhotos,
} from "./content";
import styles from "./movement.module.css";

export const metadata = {
    title: "Smart Farmers Movement | GoodLife Smart Farming Network",
    description: "Explore the Smart Farmers Movement's agricultural training, farmer networks, technology and partnerships across Africa.",
};

function MovementSection({ id, title, muted, children }) {
    return (
        <section id={id} aria-labelledby={id + "-heading"} className={muted ? styles.mutedSection : styles.section}>
            <div className="container">
                <h2 id={id + "-heading"}>{title}</h2>
                {children}
            </div>
        </section>
    );
}

function WorkGallery() {
    return (
        <ul className={styles.gallery} aria-label="BDAM workshop photos">
            {workshopPhotos.map(({ src, alt }) => (
                <li key={src}>
                    <a className={styles.photo} href={src} target="_blank" rel="noopener noreferrer">
                        <Image src={src} alt={alt} fill sizes="(max-width: 575px) 46vw, (max-width: 991px) 30vw, 300px" />
                        <span className="visually-hidden"> (open full photo in a new tab)</span>
                    </a>
                </li>
            ))}
        </ul>
    );
}

export default function SmartFarmersMovementPage() {
    return (
        <div className={styles.page}>
            <section className={styles.hero} aria-labelledby="sfm-heading">
                <div className={`container ${styles.heroLayout}`}>
                    <div>
                        <h1 id="sfm-heading">{movementTitle} <span>(SFM)</span></h1>
                        <p className={styles.tagline}>{movementTagline}</p>
                        <p className={styles.attribution}>{movementAttribution}</p>
                        <div className={styles.actions}>
                            <a href="#get-involved" className={styles.heroButton}>Join the Movement</a>
                            <a href="#our-work" className={styles.secondaryButton}>See our work</a>
                        </div>
                    </div>
                    <div className={styles.heroPhoto}>
                        <Image
                            src={groupPhoto} alt="Agricultural workshop participants standing together outdoors"
                            fill priority sizes="(max-width: 991px) 100vw, 55vw"
                        />
                    </div>
                </div>
            </section>

            <nav className={styles.sectionNav} aria-label="On this page">
                <div className="container">
                    <a href="#about">About the Movement</a>
                    <a href="#what-we-do">What We Do</a>
                    <a href="#our-work">Our Work</a>
                    <a href="#digital-infrastructure">Digital Tools</a>
                    <a href="#get-involved">Get Involved</a>
                </div>
            </nav>

            <MovementSection id="about" title="About the Movement">
                <div className={styles.prose}>
                    <p>Smart Farmers Movement (SFM) is an agricultural capacity-building, technology adoption and farmer empowerment initiative established by GoodLife Smart Farming Network Ltd (GSFN) to advance agricultural development through knowledge, innovation, collaboration and access to opportunities.</p>
                    <p>The movement brings together farmers, agricultural entrepreneurs, young people, agricultural professionals, institutions, development organisations and private-sector stakeholders to promote a more productive, technology-enabled and economically sustainable agricultural ecosystem.</p>
                    <p>We recognise that the future of agriculture requires more than traditional farming practices. It demands informed farmers, improved production systems, digital innovation, stronger agricultural enterprises and access to reliable markets and resources.</p>
                    <p>Through training, institutional partnerships, community engagement and digital agricultural solutions, SFM is building a network of empowered individuals and organisations committed to transforming agriculture across Africa.</p>
                </div>
                <div className={styles.twoColumns}>
                    <article className={styles.card}>
                        <h3>Our Vision</h3>
                        <p>To build a connected community of knowledgeable, innovative and empowered farmers driving agricultural transformation, enterprise development and food security across Africa.</p>
                    </article>
                    <article className={styles.card}>
                        <h3>Our Mission</h3>
                        <p>To equip farmers and agricultural stakeholders with practical knowledge, modern technologies, business development skills and access to opportunities through structured training, strategic partnerships and digital innovation.</p>
                    </article>
                </div>
            </MovementSection>

            <MovementSection id="why-agriculture" title="Why Agriculture? Why Africa?" muted>
                <div className={styles.twoColumns}>
                    <div>
                        <h3>Why Agriculture?</h3>
                        <p>Agriculture is more than food production. It is a foundation for economic growth, job creation, enterprise development and human survival. Yet, despite its enormous potential, millions of farmers still lack access to the knowledge, technology, resources and markets needed to maximise their productivity. We believe the future of agriculture lies in empowering farmers with the right skills, systems and opportunities to turn their efforts into sustainable prosperity.</p>
                    </div>
                    <div>
                        <h3>Why Africa?</h3>
                        <p>Africa is home to vast agricultural resources, a growing young population and enormous untapped potential. Yet the continent continues to face challenges in food production, agricultural technology adoption, market access and value-chain development. We see Africa as a continent positioned to lead agricultural transformation. Our starting point is Africa because we believe its agricultural future must be shaped by its people, powered by innovation and strengthened through collaboration.</p>
                    </div>
                </div>
                <blockquote className={styles.conviction}>
                    Our conviction is simple. Africa has tremendous agricultural potential. More empowered farmers, smarter systems and stronger opportunities can unlock it.
                </blockquote>
            </MovementSection>

            <MovementSection id="objectives" title="Aims and Objectives">
                <p>The Smart Farmers Movement is established to:</p>
                <ol className={styles.objectives}>
                    {objectives.map(([title, description]) => (
                        <li key={title}><strong>{title}</strong><div>{description}</div></li>
                    ))}
                </ol>
            </MovementSection>

            <MovementSection id="what-we-do" title="What We Do" muted>
                <p>Our activities are structured around six major areas:</p>
                <div className={styles.cards}>
                    {activities.map(([title, description]) => (
                        <article key={title} className={styles.card}>
                            <h3>{title}</h3>
                            <p>{description}</p>
                        </article>
                    ))}
                </div>
            </MovementSection>

            <MovementSection id="implementation" title="Our Programme Implementation Model">
                <p className={styles.prose}>The Smart Farmers Movement operates through a structured and collaborative model designed to ensure effective programme delivery, local participation and measurable outcomes.</p>
                <ol className={styles.process}>
                    {implementation.map(([title, description]) => (
                        <li key={title}><h3>{title}</h3><p>{description}</p></li>
                    ))}
                </ol>
            </MovementSection>

            <MovementSection id="training" title="Our Training and Development Areas" muted>
                <p>Our programmes are designed to address practical agricultural needs and emerging opportunities across different agricultural value chains.</p>
                <ul className={styles.bullets}>{trainingAreas.map((item) => <li key={item}>{item}</li>)}</ul>
                <p>Training content is adapted to local agricultural needs, participant experience and available technical resources.</p>
            </MovementSection>

            <MovementSection id="our-work" title="Our Work and Progress So Far">
                <div className={styles.prose}>
                    <p>The Smart Farmers Movement builds on the agricultural development activities, institutional engagements and technology initiatives of GoodLife Smart Farming Network Ltd.</p>
                    <p>Our foundational work includes:</p>
                </div>
                <article className={styles.engagement}>
                    <div>
                        <h3>Institutional Engagement with BNARDA</h3>
                        <p>We have engaged the Benue State Agricultural and Rural Development Authority (BNARDA) as part of our efforts to strengthen institutional collaboration, agricultural extension and farmer capacity development.</p>
                    </div>
                    <figure className={styles.video}>
                        <video
                            src={engagementVideo} poster="/assets/img/bnarnda/engagement-poster.jpg"
                            controls playsInline preload="none" aria-label="Video of the BNARDA institutional engagement"
                        />
                        <figcaption>Institutional engagement with BNARDA</figcaption>
                    </figure>
                </article>
                <article className={styles.workItem}>
                    <h3>Agricultural Capacity-Building Collaboration with BDAM</h3>
                    <p className={styles.prose}>In October 2026, GSFN collaborated with the Bureau for Agricultural Development and Mechanization (BDAM) on an extension capacity-building training programme, contributing to efforts to strengthen agricultural knowledge and extension service delivery.</p>
                    <WorkGallery />
                </article>
                <div className={styles.twoColumns}>
                    <article className={styles.card}>
                        <h3>Farmer Network Development</h3>
                        <p>We are building relationships with farmers, cooperatives, agricultural professionals, extension workers and agribusiness stakeholders to establish a wider community for knowledge exchange and agricultural development.</p>
                    </article>
                    <article className={styles.card}>
                        <h3>Institutional and Regional Expansion</h3>
                        <p>We are establishing partnership frameworks to extend SFM training, farmer empowerment and community development initiatives across Nigerian states and other African countries.</p>
                    </article>
                    <article className={styles.card}>
                        <h3>Development of FarmVerse</h3>
                        <p>We are developing FarmVerse, our proprietary digital agricultural platform, to support farmer onboarding, agricultural advisory, farm management, market access and connections across the agricultural value chain.</p>
                        <FarmverseApkLink source="sfm" className={styles.button}>Download the FarmVerse APK</FarmverseApkLink>
                    </article>
                    <article className={`${styles.card} ${styles.ednaCard}`}>
                        <div>
                            <h3>Development of Edna AI</h3>
                            <p>We are developing Edna AI, an AI-powered agricultural assistant designed to make agricultural information and advisory support more accessible through digital interaction.</p>
                        </div>
                        <Image src="/assets/img/edna.jpg" alt="Edna AI, the Smart Farming Network's digital agricultural assistant" width={120} height={120} />
                    </article>
                </div>
                <p className={styles.note}>Our progress will continue to be documented through programme reports, institutional collaborations, participant records and measurable outcomes.</p>
            </MovementSection>

            <MovementSection id="digital-infrastructure" title="Our Digital Infrastructure" muted>
                <p>The movement is supported by the digital innovation ecosystem of GoodLife Smart Farming Network Ltd.</p>
                <div className={styles.twoColumns}>
                    <article className={styles.card}>
                        <h3>FarmVerse</h3>
                        <p>FarmVerse is our proprietary digital agricultural platform connecting farmers, agribusinesses, markets, agricultural information and opportunities. It provides digital infrastructure to support the development of a more connected and technology-enabled farming ecosystem.</p>
                        <Link className={styles.textLink} href="/farmverse">Explore FarmVerse</Link>
                    </article>
                    <article className={styles.card}>
                        <h3>Edna AI</h3>
                        <p>Edna AI is an agricultural artificial intelligence assistant designed to help farmers access relevant agricultural information, guidance and advisory support through digital interaction.</p>
                    </article>
                </div>
                <p className={styles.note}>Together, these solutions support our commitment to making agricultural knowledge, technology and opportunities more accessible to farming communities.</p>
            </MovementSection>

            <MovementSection id="partnerships" title="Our Institutional Partnership Network">
                <p>We believe that sustainable agricultural transformation requires collaboration across government, research, development and the private sector.</p>
                <p>We welcome partnerships with:</p>
                <ul className={styles.bullets}>{partnershipAreas.map((item) => <li key={item}>{item}</li>)}</ul>
                <p className={styles.prose}>Through these partnerships, we seek to mobilise farmers, develop training programmes, facilitate technical support, promote technology adoption and create sustainable empowerment opportunities.</p>
            </MovementSection>

            <MovementSection id="get-involved" title="Become Part of the Movement" muted>
                <p className={styles.prose}>The Smart Farmers Movement is open to individuals and organisations who share our commitment to agricultural innovation, farmer development and sustainable economic growth.</p>
                <div className={styles.twoColumns}>
                    {waysToJoin.map(({ title, paragraphs, action, subject }) => (
                        <article key={title} className={`${styles.card} ${styles.joinCard}`}>
                            <h3>{title}</h3>
                            {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                            <a href={`mailto:${movementEmail}?subject=${encodeURIComponent(subject)}`} className={styles.button}>{action}</a>
                        </article>
                    ))}
                </div>
            </MovementSection>

            <section className={styles.closing} aria-labelledby="join-us-heading">
                <div className="container">
                    <h2 id="join-us-heading">Join Us in Building the Future of Agriculture</h2>
                    <p>The future of agriculture is smarter, more connected and more collaborative.</p>
                    <p>Be part of the movement. Become a member, volunteer, ambassador or institutional partner.</p>
                    <div className={styles.contact}>
                        <div>
                            <strong>{movementTitle} (SFM)</strong>
                            <p>{movementTagline}</p>
                            <p>{movementAttribution}</p>
                        </div>
                        <address aria-label="Smart Farmers Movement contact">
                            <a href={`mailto:${movementEmail}`}>{movementEmail}</a>
                            <a href="tel:+2349121881781">+234 (0) 912-188-1781</a>
                        </address>
                    </div>
                </div>
            </section>
        </div>
    );
}
