
import { FormattedMessage, useIntl } from "react-intl";
import type { Service } from "@/types/globalTypes";

export const ServiceBenefits = ({ service }: { service: Service }) => {
  const es = useIntl().locale.startsWith("es");
  return <section aria-labelledby="service-benefits" className="editorial-shell editorial-service-benefits">
    <h2 id="service-benefits">{es ? "Beneficios del servicio" : "Service benefits"}</h2>
    <ul>{service.benefits.map(benefit => <li key={benefit.title}>
      <span aria-hidden="true">{benefit.icon}</span>
      <h3><FormattedMessage id={benefit.title} /></h3>
      <p><FormattedMessage id={benefit.description} /></p>
    </li>)}</ul>
  </section>;
};
