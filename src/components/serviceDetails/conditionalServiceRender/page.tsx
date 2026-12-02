"use client";

import { Model3d } from "../../model3d";
import { TintAccordion } from "../../accordion";
import { PpfAccordion } from "../../ppfAccordion/page";
import { usePathname } from "next/navigation";
import { servicesArray, carWashIncludes } from "@/constants";
import { useTint } from "@/hooks/useTint";
import { ServiceBenefits } from "../serviceBenefits/page";
import Link from "next/link";
import { useIntl } from "react-intl";

export default function ServiceDetails() {
  const { tintName } = useTint();
  const { locale } = useIntl();
  const pathname = usePathname();
  const slug = pathname.split("/").pop();

  const currentService =
    slug === "carwash"
      ? carWashIncludes
      : servicesArray.find((item) => item.service === slug) || servicesArray[0];

  const isPPF = currentService.service === "paint-protection-film";
  const hasModel = !!currentService.threeDModel;

  if (currentService.service === "automotive-tinting") {
    return <>
      <ServiceBenefits service={currentService} />
      <div className="home-width service-showroom-link">
        <Link className="home-button home-button-primary" href="/#configure">
          {locale === "es" ? "Personaliza tu polarizado en 3D" : "Customize your window tint in 3D"}
        </Link>
      </div>
    </>;
  }

  if (!hasModel) {
    return <ServiceBenefits service={currentService} />;
  }

  return (
    <>
      <Model3d
        titleId={currentService.title}
        buttonId="block.model3d.square.button"
        modelSrc={currentService.threeDModel || ""}
        fallbackImage={currentService.image}
        tintName={!isPPF ? tintName : undefined}>
        {isPPF ? <PpfAccordion /> : <TintAccordion />}
      </Model3d>
    </>
  );
}
