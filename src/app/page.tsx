import Headshot from "@/containers/homepage/headshot-section";
import Services from "@/containers/homepage/services-section";
import About from "@/containers/homepage/about-section";
import Portfolio from "@/containers/homepage/portfolio-section";
import Skills from "@/containers/homepage/skills-section";
import Contact from "@/containers/homepage/contact-section";
import Loading from "@/app/loading";
import { Fragment, Suspense } from "react";
import { HeadshotConstants, AboutConstants, ContactConstants, PortfolioConstants, ServicesConstants, SkillsConstants } from "@/app/constants";

export default function Page() {
    return (
      <Fragment>
        {/* <Suspense fallback={<Loading />}>
          <Headshot {...HeadshotConstants} />
        </Suspense>
        <Services {...ServicesConstants} />
        <About {...AboutConstants} />
        <Portfolio {...PortfolioConstants} /> */}
        <Skills {...SkillsConstants} />
        <Contact {...ContactConstants} />
      </Fragment>
    )
  }