const page = document.body.dataset.page;
const links = [
  ["index.html", "nav_home"],
  ["services.html", "nav_services"],
  ["contact.html", "nav_contact"]
];
const footerLinks = [
  ["index.html", "nav_home"],
  ["index.html#about", "nav_about"],
  ["services.html", "nav_services"],
  ["quote.html", "nav_quote"],
  ["contact.html", "nav_contact"]
];

const flagZA = `<svg class="flag-sm" viewBox="0 0 36 24"><rect width="36" height="12" fill="#E03C31"/><rect y="12" width="36" height="12" fill="#001489"/><path d="M0,0 L16,12 L0,24 Z" fill="#000"/><path d="M0,2.5 L12.5,12 L0,21.5" fill="none" stroke="#FFB81C" stroke-width="2.5"/><path d="M0,0 L14,12 L0,24 M13,12 H36" fill="none" stroke="#fff" stroke-width="6.5"/><path d="M0,0 L14,12 L0,24 M13,12 H36" fill="none" stroke="#007749" stroke-width="4"/></svg>`;
const flagMZ = `<svg class="flag-sm" viewBox="0 0 36 24"><rect width="36" height="8" fill="#007168"/><rect y="8" width="36" height="8" fill="#000"/><rect y="16" width="36" height="8" fill="#FCE100"/><rect y="7" width="36" height="1.5" fill="#fff"/><rect y="15.5" width="36" height="1.5" fill="#fff"/><polygon points="0,0 16,12 0,24" fill="#D21034"/><polygon points="5.5,7.5 6.6,10.8 10,10.8 7.2,12.8 8.3,16 5.5,14 2.7,16 3.8,12.8 1,10.8 4.4,10.8" fill="#FCE100"/></svg>`;
const flagGB = `<svg class="flag-sm" viewBox="0 0 36 24" aria-hidden="true" focusable="false"><rect width="36" height="24" fill="#012169"/><path d="M0,0 L36,24 M36,0 L0,24" stroke="#fff" stroke-width="5"/><path d="M0,0 L36,24 M36,0 L0,24" stroke="#C8102E" stroke-width="2.4"/><path d="M18,0 V24 M0,12 H36" stroke="#fff" stroke-width="8"/><path d="M18,0 V24 M0,12 H36" stroke="#C8102E" stroke-width="4.6"/></svg>`;
const flagPT = `<svg class="flag-sm" viewBox="0 0 36 24" aria-hidden="true" focusable="false"><rect width="14.4" height="24" fill="#006600"/><rect x="14.4" width="21.6" height="24" fill="#FF0000"/><circle cx="14.4" cy="12" r="5.6" fill="#FFE600"/><circle cx="14.4" cy="12" r="4.3" fill="none" stroke="#006600" stroke-width=".7"/><path d="M14.4,6.4 V17.6 M8.8,12 H20 M10.5,8.1 L18.3,15.9 M18.3,8.1 L10.5,15.9" stroke="#006600" stroke-width=".6" fill="none"/><path d="M11.3,10.1 H17.5 V14.4 C17.5,16.6 14.4,18 14.4,18 C14.4,18 11.3,16.6 11.3,14.4 Z" fill="#fff" stroke="#006600" stroke-width=".5"/><path d="M12.6,11.3 H16.2 V14.3 C16.2,15.8 14.4,16.8 14.4,16.8 C14.4,16.8 12.6,15.8 12.6,14.3 Z" fill="#D21034"/><circle cx="14.4" cy="13.4" r=".9" fill="#fff" stroke="#006600" stroke-width=".35"/></svg>`;

const I18N = {
  en: {
    rotWords: ["Sourcing", "Supply", "Logistics", "Delivery"],
    bk_estimate_caveat_short:"Indicative only; pending line items are excluded from this subtotal, and SAPROLO must approve actual tariffs before launch.",bk_estimated_subtotal:"Indicative freight subtotal",bk_bulk_pending_note:"Collection, warehouse handling, border/customs charges, selected extras and destination delivery are not included in this bulk subtotal. These planning tariffs require SAPROLO approval. VAT and import duties are excluded.",bk_yes:"Yes",bk_warehouse_handling:"Warehouse handling (if applicable)",bk_destination_delivery:"Destination delivery / handling",bk_contact_details:"Customer contact",bk_chargeable_weight:"Estimated chargeable weight",bk_route_display:"SAPROLO Johannesburg, South Africa → Maputo, Mozambique",bk_warehouse_location:"Johannesburg, South Africa",bk_delivery_method:"Destination delivery method",
    nav_home: "Home", nav_about: "About", nav_services: "Services", nav_quote: "Get a Quote", nav_track: "Track", nav_contact: "Contact",
    nav_cta: "Request a Quote →", top_hours: "Mon–Sat 07:00–18:00",
    country_za: "South Africa", country_mz: "Mozambique", city_maputo: "Maputo, Mozambique",
    ft_desc: "Sourcing, supply, logistics and delivery between South Africa and Mozambique. On time, every time.",
    ft_comp: "Company", ft_serv: "Services", ft_touch: "Get in touch",
    ft_rights: "All rights reserved.", ft_pow: "Powered by", ft_made: "Made by",
    // Hero & Home
    hero_tag: "South Africa ⇄ Mozambique",
    hero_h1_top: "One partner for", hero_h1_bot: "across the border.",
    hero_lead: "We source it, move it and deliver it. Procurement, freight, customs and last-mile delivery between South Africa and Mozambique, with one team accountable from order to doorstep.",
    hero_btn1: "Our Services →", hero_btn2: "Talk to us",
    stat_countries: "Countries", stat_services: "Connected services", stat_account: "Point of accountability",
    // Calculator
    calc_title: "Freight Quote & Booking", calc_sub: "Get your logistics quote and book collection.",
    tab_parcel: "Parcel / Pallet (kg)", tab_bulk: "Bulk / 34t Truck (Tons)",
    bk_tag:"Johannesburg → Maputo",bk_heading:"Plan your shipment in a few steps",bk_intro:"Choose how your goods reach our Johannesburg warehouse, add shipment details and send a quote request. SAPROLO will confirm availability and final charges.",bk_warehouse:"SAPROLO receiving warehouse",bk_destination:"Destination",bk_assurance:"Any estimate shown is indicative. Collection zones, delivery method and final pricing are confirmed by SAPROLO.",bk_step1:"Shipment",bk_step2:"Service",bk_step3:"Cargo",bk_step4:"Extras",bk_step5:"Review",bk_step_count1:"Step 1 of 5",bk_step_count2:"Step 2 of 5",bk_step_count3:"Step 3 of 5",bk_step_count4:"Step 4 of 5",bk_step_count5:"Step 5 of 5",bk_ship_title:"What are you shipping?",bk_ship_help:"Choose the option that best describes your shipment.",bk_parcel_help:"Price by dimensions and chargeable weight",bk_bulk_help:"Price by tonnes, load and vehicle requirements",bk_continue:"Continue →",bk_service_title:"How will your goods reach us?",bk_service_help:"Both options continue from the Johannesburg warehouse to Maputo.",bk_drop_summary:"Johannesburg warehouse → Maputo",bk_collect_label:"Please collect from my address",bk_collect_summary:"Your address → warehouse → Maputo",bk_collection_title:"Collection details",bk_company:"Company (optional)",bk_contact_person:"Collection contact name",bk_collection_date:"Preferred collection date",bk_pickup_address:"Full pickup address",bk_suburb_city:"Suburb / city",bk_pickup_zone:"Collection city for estimate",bk_access:"Access instructions",bk_zone_note:"Collection coverage is checked by SAPROLO. The city-level distance is an estimate only.",bk_route_label:"Your route",bk_delivery_confirm:"Delivery method at destination will be confirmed by SAPROLO.",bk_back:"← Back",bk_cargo_title:"Tell us about the cargo",bk_cargo_help:"Accurate details help SAPROLO review the shipment and prepare a formal quote.",bk_goods:"Goods description",bk_total_weight:"Calculated total actual weight",bk_load_type:"Load / vehicle type",bk_loading:"Loading assistance required",bk_offloading:"Offloading assistance required",bk_special_handling:"Special handling or vehicle requirements",bk_extras_title:"Additional services and estimate",bk_extras_help:"Optional services and related fees are subject to availability and SAPROLO confirmation.",bk_subject_confirm:"Price and availability subject to confirmation",bk_estimate_caveat:"This estimate uses the website’s current indicative tariff logic. Lines marked subject to confirmation are excluded from the subtotal. SAPROLO must confirm rates, collection coverage, insurance and destination charges before acceptance. VAT and import duties are excluded.",bk_customs_review:"SAPROLO will manually review commercial invoices, permits and customs documents. This estimate does not clear goods through customs.",bk_review:"Review request →",bk_review_title:"Review and send your request",bk_review_help:"Check your route, cargo and estimate. SAPROLO will review the request and confirm a formal quote.",bk_customer_name:"Your name",bk_declaration:"I have described the goods accurately and understand restricted goods may need review.",bk_email_notice:"Continue opens a prepared email to SAPROLO. Your request is sent only after you press Send in your email app; this static website does not yet save requests to an operations dashboard.",bk_submit:"Prepare quote request email →",bk_review_route:"Route",bk_review_service:"Service option",bk_review_collection:"Collection details",bk_review_cargo:"Cargo",bk_review_extras:"Additional services",bk_review_estimate:"Indicative estimate",bk_review_pending:"Subject to confirmation",bk_request_prepared:"Your request email is ready",bk_reference:"Request reference",bk_send_reminder:"Your email app should open with the request details. Press Send there to submit it to SAPROLO.",bk_email_fallback:"If no email app opened, use this link to prepare the request email.",bk_email_link:"Open request email",bk_continue_booking:"Continue booking →",bk_estimated_freight:"Cross-border freight",bk_estimated_collection:"Collection to Johannesburg warehouse",bk_estimated_border:"Border and customs allowance",bk_estimated_extras:"Selected extras",bk_estimated_insurance:"Indicative insurance allowance",bk_estimated_transit:"Estimated road distance",bk_estimated_days:"Indicative transit time",bk_pickup_other:"Other / confirm with SAPROLO",bk_route_phase1:"Phase 1 destination: Maputo, Mozambique",bk_email_subject:"SAPROLO quote request",
    calc_service: "Select service option", calc_drop: "I’ll deliver to SAPROLO warehouse", calc_collect: "Collect from my premises",
    calc_drop_route: "Johannesburg warehouse → final destination", calc_collect_route: "Your address → SAPROLO warehouse → final destination",
    calc_collection_address: "Collection address", calc_collection_placeholder: "Enter collection address", calc_collection_city: "Collection city", calc_warehouse: "SAPROLO warehouse", calc_destination: "Final delivery destination",
    res_pickup_leg: "Collection to warehouse",
    calc_from: "From", calc_to: "To", calc_l: "L (cm)", calc_w: "W (cm)", calc_h: "H (cm)", calc_qty: "Qty",
    calc_kg: "Weight per item (kg)", calc_val: "Goods value (R)",
    calc_tons: "Quantity (Tons)", calc_cargo: "Commodity",
    cg_coal: "Coal / Chrome / Minerals", cg_agri: "Beans / Grain / Agri (Backhaul)", cg_const: "Construction / Steel / Cement",
    calc_diesel: "Client supplies diesel (Net)", calc_backhaul: "Backhaul rate",
    calc_exp: "Express", calc_frag: "Fragile", calc_ins: "Insurance", calc_btn: "Calculate Rate",
    res_total: "Estimated total", res_transit: "Transit", res_days: "days",
    res_dist: "Distance (road est.)", res_cw: "Chargeable weight", res_freight: "Freight",
    res_rate_ton: "Rate per ton", res_loads: "34t Side-tipper loads", res_inc: "Included", res_inc_val: "Trucks, drivers, tolls & maintenance",
    res_diesel_lbl: "Diesel", res_diesel_net: "Supplied by client (Net)", res_route_type: "Tariff basis",
    res_outbound: "Standard outbound", res_back_leg: "Backhaul / return trip",
    res_collect: "Door collection", res_drop: "Warehouse drop-off", res_free: "Free",
    res_border: "Border & customs handling", res_extras: "Express / fragile", res_ins: "Insurance",
    res_note: "Indicative estimate excl. VAT & duties. Final quote confirmed by our team.",
    res_note_bulk: "Calibrated on 34t side-tipper corridor rates (trucks, drivers, tolls & truck border fees included; product customs clearing & diesel per selection).",
    res_book: "Book this shipment →",
    err_same: "Origin and destination must be different.",
    // Features & Home sections
    f1_t: "Sourcing", f1_d: "Vetted suppliers, best price",
    f2_t: "Supply", f2_d: "Procurement for any project",
    f3_t: "Logistics", f3_d: "Freight, customs & storage",
    f4_t: "Delivery", f4_d: "Collection to doorstep",
    why_tag: "Why SAPROLO", why_h2: "When supply stops, business stops.",
    why_p: "A missing part or a delayed load costs money every hour. We take care of finding, buying and moving what you need, so you can focus on running your business.",
    why_c1: "We understand your operation before we quote",
    why_c2: "Customs clearing at Lebombo / Ressano Garcia handled",
    why_c3: "Free drop-off at our warehouse, or we collect",
    why_c4: "Measured by what we deliver, not what we promise",
    why_btn: "About us →",
    how_tag: "How it works", how_h2: "From request to doorstep",
    s1_t: "Request", s1_d: "Tell us what you need, or get an instant estimate.",
    s2_t: "Source", s2_d: "We find, verify and buy the goods for you.",
    s3_t: "Ship & clear", s3_d: "Road freight, documents and border clearing.",
    s4_t: "Deliver", s4_d: "To your door or site, with proof of delivery.",
    cor_tag: "The Maputo Corridor", cor_h2: "The shortest route from Gauteng to the sea",
    cor_p: "We run along one of Southern Africa's busiest trade routes, the N4, which links South Africa's industrial heartland to the Port of Maputo.",
    st1: "Gauteng hub", st2: "N4 toll route", st3: "SA border post", st4: "MZ border post", st5: "Port & city",
    fc1: "Johannesburg to Maputo by road", fc2_b: "1 border", fc2: "Clearing handled for you", fc3_b: "Port access", fc3: "Deep-water Port of Maputo",
    ind_tag: "Industries", ind_h2: "What we move",
    in1: "Construction materials", in2: "Mining equipment", in3: "Electrical & solar", in4: "Agriculture", in5: "Vehicle parts", in6: "Food & beverage", in7: "PPE & tools", in8: "Retail stock", in9: "Machinery",
    cmp_tag: "Compliance", cmp_h2: "Paperwork, sorted",
    cm1: "Customs clearing", cm2: "Import & export documents", cm3: "Contra Marca (MZ)", cm4: "SADC certificates", cm5: "Permits", cm6: "Duty & duty-free", cm7: "Cargo insurance",
    cta_h2: "Tell us what you need. We'll handle the rest.", cta_p: "Get a solution and a price. No obligation.",
    cta_b1: "Request a Quote →", cta_b2: "WhatsApp us",
    // About
    ab_tag: "About us", ab_h1: "Connecting two economies", ab_bc: "Home › About",
    ab_who_tag: "Who we are", ab_who_h2: "Your procurement & logistics partner",
    ab_who_p1: "SAPROLO is a procurement and logistics company operating between South Africa and Mozambique. We help businesses, projects and individuals source products, move them safely across the border and deliver them where they're needed.",
    ab_who_p2: "Our work is built around the Maputo Development Corridor, one of the busiest trade routes in Southern Africa, linking Gauteng to the Port of Maputo.",
    ab_c1: "Reliable, transparent and on time", ab_c2: "Local teams on both sides of the border", ab_c3: "Powered by Clapsa",
    ab_st1: "Countries served", ab_st2: "Cities covered", ab_st3: "Connected services", ab_st4: "Point of accountability",
    ab_val_tag: "Our values", ab_val_h2: "How we work",
    ab_m_t: "Mission", ab_m_d: "To make cross-border trade between South Africa and Mozambique simple, reliable and affordable, from sourcing to delivery.",
    ab_v_t: "Vision", ab_v_d: "To be the most trusted procurement and logistics partner on the Maputo Corridor.",
    ab_v1_t: "Delivery first", ab_v1_d: "Measured by what is delivered, not what is promised.",
    ab_v2_t: "Ownership", ab_v2_d: "One team owns the outcome, start to finish.",
    ab_v3_t: "Transparency", ab_v3_d: "Clear prices and honest timelines.",
    ab_v4_t: "Safety", ab_v4_d: "Your cargo, handled with care and insured.",
    ab_band_h2: "Let's work together", ab_band_p: "Tell us what you need moved.", ab_band_btn: "Contact us →",
    // Services
    sv_tag: "Services", sv_h1: "Everything your supply chain needs", sv_bc: "Home › Services",
    sv1_tag: "01 · Sourcing", sv1_h2: "The right products at the right price",
    sv1_p: "We find and vet suppliers in South Africa and beyond, compare prices and check quality before anything ships.",
    sv1_c1: "Supplier search & verification", sv1_c2: "Price negotiation", sv1_c3: "Quality inspection",
    sv2_tag: "02 · Supply", sv2_h2: "Procurement for business & projects",
    sv2_p: "Construction materials, equipment, retail stock or spare parts. We buy, consolidate and supply on your behalf.",
    sv2_c1: "Bulk and project procurement", sv2_c2: "Order consolidation", sv2_c3: "Scheduled supply contracts",
    sv3_tag: "03 · Logistics", sv3_h2: "Cross-border freight & customs",
    sv3_p: "Full and part loads by road, warehousing, and customs clearance through the Lebombo / Ressano Garcia border.",
    sv3_c1: "FTL & LTL road freight", sv3_c2: "Customs clearing & documentation", sv3_c3: "Secure warehousing",
    sv4_tag: "04 · Delivery", sv4_h2: "Collection & last-mile delivery",
    sv4_p: "Drop your goods at our warehouse or let us collect. We deliver to homes, shops and project sites.",
    sv4_c1: "Door-to-door collection", sv4_c2: "Express options", sv4_c3: "Proof of delivery", sv4_btn: "Get a quote →",
    // Quote
    qt_tag: "Freight booking", qt_h1: "Freight quote and booking", qt_bc: "Tell us about your shipment",
    qt_how_tag: "How pricing works", qt_how_h2: "Transparent, fair rates",
    qt_how_p: "Your rate is based on road distance and chargeable weight, which is the higher of the actual weight and the volumetric weight (L × W × H ÷ 5000).",
    qt_c1: "Free drop-off at our warehouse", qt_c2: "Door collection is priced separately by collection distance", qt_c3: "Border & customs handling included for cross-border routes", qt_c4: "Optional express, fragile handling and insurance",
    qt_note: "Estimates exclude VAT and import duties. Our team will confirm the final quote.",
    // Contact
    ct_tag: "Contact", ct_h1: "Let's talk logistics", ct_bc: "Home › Contact",
    ct_get_tag: "Get in touch", ct_get_h2: "We reply within one business day",
    ct_phone_lbl: "Phone / WhatsApp", ct_email_lbl: "Email",
    cf_title: "Send a message", cf_name: "Name", cf_phone: "Phone", cf_email: "Email", cf_service: "Service",
    cf_opt1: "Logistics / Freight", cf_opt2: "Sourcing", cf_opt3: "Supply / Procurement", cf_opt4: "Delivery",
    cf_msg: "Message", cf_btn: "Send Message",
    cf_thanks_h3: "Thank you!", cf_thanks_p: "We received your message and will get back to you shortly.",
    cf_prefill: (r, e) => `Hi, I'd like to book a shipment: ${r} (online estimate R ${e}).`
  },
  pt: {
    rotWords: ["Procura", "Fornecimento", "Logística", "Entrega"],
    bk_estimate_caveat_short:"Apenas indicativo; os itens pendentes não estão incluídos neste subtotal e a SAPROLO deve aprovar as tarifas reais antes do lançamento.",bk_estimated_subtotal:"Subtotal indicativo do frete",bk_bulk_pending_note:"Recolha, manuseamento no armazém, encargos de fronteira/alfândega, extras e entrega no destino não estão incluídos. As tarifas indicativas precisam de aprovação da SAPROLO. IVA e direitos de importação não estão incluídos.",bk_yes:"Sim",bk_warehouse_handling:"Manuseamento no armazém (se aplicável)",bk_destination_delivery:"Entrega / manuseamento no destino",bk_contact_details:"Contacto do cliente",bk_chargeable_weight:"Peso taxável estimado",bk_route_display:"Armazém SAPROLO em Joanesburgo, África do Sul → Maputo, Moçambique",bk_warehouse_location:"Joanesburgo, África do Sul",bk_delivery_method:"Método de entrega no destino",
    nav_home: "Início", nav_about: "Sobre", nav_services: "Serviços", nav_quote: "Cotação", nav_track: "Rastrear", nav_contact: "Contacto",
    nav_cta: "Pedir Cotação →", top_hours: "Seg–Sáb 07:00–18:00",
    country_za: "África do Sul", country_mz: "Moçambique", city_maputo: "Maputo, Moçambique",
    ft_desc: "Procura, fornecimento, logística e entrega entre a África do Sul e Moçambique. A tempo, sempre.",
    ft_comp: "Empresa", ft_serv: "Serviços", ft_touch: "Contactos",
    ft_rights: "Todos os direitos reservados.", ft_pow: "Desenvolvido por", ft_made: "Feito por",
    // Hero & Home
    hero_tag: "África do Sul ⇄ Moçambique",
    hero_h1_top: "Um único parceiro para", hero_h1_bot: "além-fronteiras.",
    hero_lead: "Procuramos, transportamos e entregamos. Compras, carga rodoviária, alfândega e entrega porta-a-porta entre a África do Sul e Moçambique, com uma equipa responsável do pedido à entrega.",
    hero_btn1: "Nossos Serviços →", hero_btn2: "Fale connosco",
    stat_countries: "Países", stat_services: "Serviços integrados", stat_account: "Ponto de responsabilidade",
    // Calculator
    calc_title: "Cotação e Reserva de Frete", calc_sub: "Obtenha a sua cotação e solicite a recolha.",
    tab_parcel: "Encomenda / Palete (kg)", tab_bulk: "Granel / Camião 34t (Ton)",
    bk_tag:"Joanesburgo → Maputo",bk_heading:"Prepare o seu envio em poucos passos",bk_intro:"Escolha como a mercadoria chegará ao nosso armazém em Joanesburgo, adicione os detalhes e envie um pedido de cotação. A SAPROLO confirmará a disponibilidade e os custos finais.",bk_warehouse:"Armazém de receção SAPROLO",bk_destination:"Destino",bk_assurance:"Qualquer estimativa é indicativa. A SAPROLO confirmará as zonas de recolha, o método de entrega e o preço final.",bk_step1:"Envio",bk_step2:"Serviço",bk_step3:"Carga",bk_step4:"Extras",bk_step5:"Revisão",bk_step_count1:"Passo 1 de 5",bk_step_count2:"Passo 2 de 5",bk_step_count3:"Passo 3 de 5",bk_step_count4:"Passo 4 de 5",bk_step_count5:"Passo 5 de 5",bk_ship_title:"O que pretende enviar?",bk_ship_help:"Escolha a opção que melhor descreve o envio.",bk_parcel_help:"Preço por dimensões e peso taxável",bk_bulk_help:"Preço por toneladas, carga e veículo",bk_continue:"Continuar →",bk_service_title:"Como chegará a mercadoria até nós?",bk_service_help:"As duas opções seguem do armazém de Joanesburgo para Maputo.",bk_drop_summary:"Armazém de Joanesburgo → Maputo",bk_collect_label:"Por favor, recolham na minha morada",bk_collect_summary:"A sua morada → armazém → Maputo",bk_collection_title:"Detalhes da recolha",bk_company:"Empresa (opcional)",bk_contact_person:"Nome do contacto para recolha",bk_collection_date:"Data preferida para recolha",bk_pickup_address:"Morada completa de recolha",bk_suburb_city:"Bairro / cidade",bk_pickup_zone:"Cidade de recolha para estimativa",bk_access:"Instruções de acesso",bk_zone_note:"A SAPROLO confirmará a cobertura da recolha. A distância por cidade é apenas uma estimativa.",bk_route_label:"A sua rota",bk_delivery_confirm:"A SAPROLO confirmará o método de entrega no destino.",bk_back:"← Voltar",bk_cargo_title:"Conte-nos sobre a carga",bk_cargo_help:"Detalhes corretos ajudam a SAPROLO a rever o envio e preparar uma cotação formal.",bk_goods:"Descrição da mercadoria",bk_total_weight:"Peso total real calculado",bk_load_type:"Tipo de carga / veículo",bk_loading:"Necessita de assistência para carga",bk_offloading:"Necessita de assistência para descarga",bk_special_handling:"Requisitos especiais de manuseamento ou veículo",bk_extras_title:"Serviços adicionais e estimativa",bk_extras_help:"Serviços opcionais e respetivos custos dependem da disponibilidade e confirmação da SAPROLO.",bk_subject_confirm:"Preço e disponibilidade sujeitos a confirmação",bk_estimate_caveat:"Esta estimativa usa a lógica tarifária indicativa atual do site. Os itens sujeitos a confirmação não estão incluídos no subtotal. A SAPROLO deve confirmar tarifas, cobertura de recolha, seguro e encargos no destino. IVA e direitos de importação não estão incluídos.",bk_customs_review:"A SAPROLO irá rever manualmente faturas comerciais, licenças e documentos aduaneiros. Esta estimativa não efetua o desembaraço aduaneiro.",bk_review:"Rever pedido →",bk_review_title:"Reveja e envie o pedido",bk_review_help:"Confirme a rota, a carga e a estimativa. A SAPROLO irá rever o pedido e confirmar uma cotação formal.",bk_customer_name:"O seu nome",bk_declaration:"Descrevi a mercadoria corretamente e compreendo que produtos restritos podem exigir revisão.",bk_email_notice:"O botão prepara um email para a SAPROLO. O pedido só é enviado quando premir Enviar na sua aplicação de email; este site ainda não guarda pedidos num painel operacional.",bk_submit:"Preparar email de cotação →",bk_review_route:"Rota",bk_review_service:"Opção de serviço",bk_review_collection:"Detalhes da recolha",bk_review_cargo:"Carga",bk_review_extras:"Serviços adicionais",bk_review_estimate:"Estimativa indicativa",bk_review_pending:"Sujeito a confirmação",bk_request_prepared:"O email do pedido está pronto",bk_reference:"Referência do pedido",bk_send_reminder:"A aplicação de email deverá abrir com os detalhes do pedido. Prima Enviar para o submeter à SAPROLO.",bk_email_fallback:"Se a aplicação de email não abriu, use este link para preparar o pedido.",bk_email_link:"Abrir email do pedido",bk_continue_booking:"Continuar reserva →",bk_estimated_freight:"Frete transfronteiriço",bk_estimated_collection:"Percurso de recolha até ao armazém de Joanesburgo",bk_estimated_border:"Estimativa de fronteira e alfândega",bk_estimated_extras:"Extras selecionados",bk_estimated_insurance:"Estimativa indicativa de seguro",bk_estimated_transit:"Distância rodoviária estimada",bk_estimated_days:"Prazo indicativo de trânsito",bk_pickup_other:"Outro / confirmar com a SAPROLO",bk_route_phase1:"Destino da fase 1: Maputo, Moçambique",bk_email_subject:"Pedido de cotação SAPROLO",
    calc_service: "Selecione o serviço", calc_drop: "Entrego no armazém SAPROLO", calc_collect: "Recolha no meu local",
    calc_drop_route: "Armazém de Joanesburgo → destino final", calc_collect_route: "A sua morada → armazém SAPROLO → destino final",
    calc_collection_address: "Morada de recolha", calc_collection_placeholder: "Introduza a morada de recolha", calc_collection_city: "Cidade de recolha", calc_warehouse: "Armazém SAPROLO", calc_destination: "Destino final",
    res_pickup_leg: "Percurso de recolha até ao armazém",
    calc_from: "Origem", calc_to: "Destino", calc_l: "C (cm)", calc_w: "L (cm)", calc_h: "A (cm)", calc_qty: "Qtd",
    calc_kg: "Peso por item (kg)", calc_val: "Valor da carga (R)",
    calc_tons: "Quantidade (Toneladas)", calc_cargo: "Mercadoria",
    cg_coal: "Carvão / Crómio / Minerais", cg_agri: "Feijão / Grão / Agro (Retorno)", cg_const: "Construção / Aço / Cimento",
    calc_diesel: "Cliente fornece diesel (Líquido)", calc_backhaul: "Tarifa de retorno",
    calc_exp: "Expresso", calc_frag: "Frágil", calc_ins: "Seguro", calc_btn: "Calcular Tarifa",
    res_total: "Total estimado", res_transit: "Trânsito", res_days: "dias",
    res_dist: "Distância (est. estrada)", res_cw: "Peso taxável", res_freight: "Frete base",
    res_rate_ton: "Tarifa por tonelada", res_loads: "Cargas camião 34t", res_inc: "Incluído", res_inc_val: "Camiões, motoristas, portagens e manutenção",
    res_diesel_lbl: "Diesel", res_diesel_net: "Fornecido pelo cliente (Net)", res_route_type: "Base tarifária",
    res_outbound: "Ida (Standard)", res_back_leg: "Retorno (Backhaul)",
    res_collect: "Recolha ao domicílio", res_drop: "Entrega no armazém", res_free: "Grátis",
    res_border: "Fronteira e desembaraço", res_extras: "Expresso / frágil", res_ins: "Seguro",
    res_note: "Estimativa indicativa s/ IVA e direitos aduaneiros. Cotação final confirmada pela equipa.",
    res_note_bulk: "Baseado em camiões basculantes de 34t (inclui camiões, motoristas, portagens e taxas fronteiriças do camião; desembaraço do produto à parte).",
    res_book: "Reservar este envio →",
    err_same: "A origem e o destino devem ser diferentes.",
    // Features & Home sections
    f1_t: "Procura", f1_d: "Fornecedores verificados, melhor preço",
    f2_t: "Fornecimento", f2_d: "Aquisição para qualquer projeto",
    f3_t: "Logística", f3_d: "Transporte, alfândega e armazém",
    f4_t: "Entrega", f4_d: "Da recolha até à sua porta",
    why_tag: "Porquê a SAPROLO", why_h2: "Quando o fornecimento pára, o negócio pára.",
    why_p: "Uma peça em falta ou uma carga atrasada custa dinheiro a cada hora. Tratamos de encontrar, comprar e transportar o que precisa, para que se foque no seu negócio.",
    why_c1: "Compreendemos a sua operação antes de cotar",
    why_c2: "Desembaraço aduaneiro em Lebombo / Ressano Garcia incluído",
    why_c3: "Entrega gratuita no nosso armazém ou recolha no local",
    why_c4: "Medidos pelo que entregamos, não pelo que prometemos",
    why_btn: "Sobre nós →",
    how_tag: "Como funciona", how_h2: "Do pedido até à sua porta",
    s1_t: "Pedido", s1_d: "Diga-nos o que precisa ou calcule já online.",
    s2_t: "Procura", s2_d: "Encontramos, verificamos e compramos por si.",
    s3_t: "Transporte", s3_d: "Frete rodoviário, documentos e fronteira.",
    s4_t: "Entrega", s4_d: "Na sua porta ou obra, com comprovativo.",
    cor_tag: "O Corredor de Maputo", cor_h2: "A rota mais curta de Gauteng até ao mar",
    cor_p: "Operamos numa das rotas comerciais mais movimentadas da África Austral, a N4, ligando o centro industrial da África do Sul ao Porto de Maputo.",
    st1: "Centro de Gauteng", st2: "Rota N4", st3: "Fronteira SA", st4: "Fronteira MZ", st5: "Porto e cidade",
    fc1: "Joanesburgo a Maputo por estrada", fc2_b: "1 fronteira", fc2: "Desembaraço tratado por nós", fc3_b: "Acesso portuário", fc3: "Porto de águas profundas de Maputo",
    ind_tag: "Indústrias", ind_h2: "O que transportamos",
    in1: "Materiais de construção", in2: "Equipamento mineiro", in3: "Elétrico e solar", in4: "Agricultura", in5: "Peças automóveis", in6: "Alimentação e bebidas", in7: "EPI e ferramentas", in8: "Stock comercial", in9: "Maquinaria",
    cmp_tag: "Conformidade", cmp_h2: "Documentação resolvida",
    cm1: "Desembaraço aduaneiro", cm2: "Documentos de importação e exportação", cm3: "Contra Marca (MZ)", cm4: "Certificados SADC", cm5: "Licenças", cm6: "Com e sem direitos", cm7: "Seguro de carga",
    cta_h2: "Diga-nos o que precisa. Nós tratamos do resto.", cta_p: "Receba uma solução e um preço. Sem compromisso.",
    cta_b1: "Pedir Cotação →", cta_b2: "WhatsApp",
    // About
    ab_tag: "Sobre nós", ab_h1: "A ligar duas economias", ab_bc: "Início › Sobre",
    ab_who_tag: "Quem somos", ab_who_h2: "O seu parceiro de compras e logística",
    ab_who_p1: "A SAPROLO é uma empresa de procurement e logística que opera entre a África do Sul e Moçambique. Ajudamos empresas, projetos e particulares a encontrar produtos, transportá-los em segurança além-fronteiras e entregá-los onde são necessários.",
    ab_who_p2: "O nosso trabalho centra-se no Corredor de Desenvolvimento de Maputo, uma das rotas comerciais mais ativas da África Austral, ligando Gauteng ao Porto de Maputo.",
    ab_c1: "Fiável, transparente e pontual", ab_c2: "Equipas locais em ambos os lados da fronteira", ab_c3: "Powered by Clapsa",
    ab_st1: "Países atendidos", ab_st2: "Cidades cobertas", ab_st3: "Serviços integrados", ab_st4: "Ponto de responsabilidade",
    ab_val_tag: "Nossos valores", ab_val_h2: "Como trabalhamos",
    ab_m_t: "Missão", ab_m_d: "Tornar o comércio transfronteiriço entre a África do Sul e Moçambique simples, fiável e acessível, da procura à entrega.",
    ab_v_t: "Visão", ab_v_d: "Ser o parceiro de procurement e logística mais confiável no Corredor de Maputo.",
    ab_v1_t: "Entrega primeiro", ab_v1_d: "Medidos pelo que é entregue, não pelo que é prometido.",
    ab_v2_t: "Responsabilidade", ab_v2_d: "Uma única equipa assume o resultado do início ao fim.",
    ab_v3_t: "Transparência", ab_v3_d: "Preços claros e prazos honestos.",
    ab_v4_t: "Segurança", ab_v4_d: "A sua carga tratada com cuidado e seguro.",
    ab_band_h2: "Vamos trabalhar juntos", ab_band_p: "Diga-nos o que precisa transportar.", ab_band_btn: "Contacte-nos →",
    // Services
    sv_tag: "Serviços", sv_h1: "Tudo o que a sua cadeia de fornecimento precisa", sv_bc: "Início › Serviços",
    sv1_tag: "01 · Procura", sv1_h2: "Os produtos certos ao melhor preço",
    sv1_p: "Encontramos e avaliamos fornecedores na África do Sul e no exterior, comparamos preços e verificamos a qualidade antes do envio.",
    sv1_c1: "Pesquisa e verificação de fornecedores", sv1_c2: "Negociação de preços", sv1_c3: "Inspeção de qualidade",
    sv2_tag: "02 · Fornecimento", sv2_h2: "Compras para empresas e projetos",
    sv2_p: "Materiais de construção, equipamentos, stock de retalho ou peças sobressalentes. Compramos, consolidamos e fornecemos em seu nome.",
    sv2_c1: "Compras a granel e para projetos", sv2_c2: "Consolidação de encomendas", sv2_c3: "Contratos de fornecimento regular",
    sv3_tag: "03 · Logística", sv3_h2: "Transporte transfronteiriço e alfândega",
    sv3_p: "Cargas completas e grupagem rodoviária, armazenagem e desembaraço aduaneiro na fronteira de Lebombo / Ressano Garcia.",
    sv3_c1: "Carga completa (FTL) e consolidada (LTL)", sv3_c2: "Desembaraço aduaneiro e documentação", sv3_c3: "Armazenagem segura",
    sv4_tag: "04 · Entrega", sv4_h2: "Recolha e entrega porta-a-porta",
    sv4_p: "Deixe a mercadoria no nosso armazém ou nós recolhemos. Entregamos em residências, lojas e estaleiros de obra.",
    sv4_c1: "Recolha porta-a-porta", sv4_c2: "Opções expresso", sv4_c3: "Comprovativo de entrega", sv4_btn: "Pedir cotação →",
    // Quote
    qt_tag: "Reserva de frete", qt_h1: "Cotação e reserva de frete", qt_bc: "Conte-nos sobre o envio",
    qt_how_tag: "Como funcionam os preços", qt_how_h2: "Tarifas justas e transparentes",
    qt_how_p: "A tarifa baseia-se na distância rodoviária e no peso taxável, sendo considerado o maior valor entre o peso real e o peso volumétrico (C × L × A ÷ 5000).",
    qt_c1: "Entrega gratuita no nosso armazém", qt_c2: "A recolha é calculada separadamente conforme a distância", qt_c3: "Fronteira e alfândega incluídas nas rotas internacionais", qt_c4: "Opções de envio expresso, carga frágil e seguro",
    qt_note: "As estimativas excluem IVA e direitos de importação. A nossa equipa confirmará a cotação final.",
    // Contact
    ct_tag: "Contacto", ct_h1: "Vamos falar de logística", ct_bc: "Início › Contacto",
    ct_get_tag: "Fale connosco", ct_get_h2: "Respondemos em um dia útil",
    ct_phone_lbl: "Telefone / WhatsApp", ct_email_lbl: "E-mail",
    cf_title: "Enviar mensagem", cf_name: "Nome", cf_phone: "Telefone", cf_email: "E-mail", cf_service: "Serviço",
    cf_opt1: "Logística / Transporte", cf_opt2: "Procura (Sourcing)", cf_opt3: "Fornecimento / Compras", cf_opt4: "Entrega",
    cf_msg: "Mensagem", cf_btn: "Enviar Mensagem",
    cf_thanks_h3: "Obrigado!", cf_thanks_p: "Recebemos a sua mensagem e entraremos em contacto brevemente.",
    cf_prefill: (r, e) => `Olá, gostaria de reservar um envio: ${r} (estimativa online R ${e}).`
  },
  af: {
    rotWords: ["Verkryging", "Voorsiening", "Logistiek", "Aflewering"],
    bk_estimate_caveat_short:"Slegs aanduidend; hangende reëls is nie by hierdie subtotaal ingesluit nie. SAPROLO moet die tariewe goedkeur.",bk_estimated_subtotal:"Aanduidende vragsubtotaal",bk_bulk_pending_note:"Afhaal, pakhuis-hantering, grens-/doeanekoste, ekstras en aflewering by bestemming is nie ingesluit nie. SAPROLO moet die beplanningstariewe goedkeur. BTW en invoerbelasting is uitgesluit.",bk_yes:"Ja",bk_warehouse_handling:"Pakhuis-hantering (indien van toepassing)",bk_destination_delivery:"Aflewering / hantering by bestemming",bk_contact_details:"Kliëntkontak",bk_chargeable_weight:"Geskatte belasbare gewig",bk_route_display:"SAPROLO-pakhuis in Johannesburg, Suid-Afrika → Maputo, Mosambiek",bk_warehouse_location:"Johannesburg, Suid-Afrika",bk_delivery_method:"Afleweringsmetode by bestemming",
    nav_home: "Tuis", nav_about: "Oor Ons", nav_services: "Dienste", nav_quote: "Kwotasie", nav_track: "Volg", nav_contact: "Kontak",
    nav_cta: "Kry 'n Kwotasie →", top_hours: "Maan–Sat 07:00–18:00",
    country_za: "Suid-Afrika", country_mz: "Mosambiek", city_maputo: "Maputo, Mosambiek",
    ft_desc: "Verkryging, voorsiening, logistiek en aflewering tussen Suid-Afrika en Mosambiek. Betyds, elke keer.",
    ft_comp: "Maatskappy", ft_serv: "Dienste", ft_touch: "Kontak ons",
    ft_rights: "Alle regte voorbehou.", ft_pow: "Aangedryf deur", ft_made: "Gemaak deur",
    // Hero & Home
    hero_tag: "Suid-Afrika ⇄ Mosambiek",
    hero_h1_top: "Een vennoot vir", hero_h1_bot: "oor die grens.",
    hero_lead: "Ons verkry dit, vervoer dit en lewer dit af. Aankope, padvrag, doeane en aflewering tussen Suid-Afrika en Mosambiek, met een span verantwoordelik van bestelling tot voordeur.",
    hero_btn1: "Ons Dienste →", hero_btn2: "Praat met ons",
    stat_countries: "Lande", stat_services: "Geïntegreerde dienste", stat_account: "Punt van verantwoordelikheid",
    // Calculator
    calc_title: "Vragkwotasie en Bespreking", calc_sub: "Kry jou kwotasie en versoek afhaal.",
    tab_parcel: "Pakket / Palet (kg)", tab_bulk: "Grootmaat / 34t Trok (Ton)",
    bk_tag:"Johannesburg → Maputo",bk_heading:"Beplan jou versending in ’n paar stappe",bk_intro:"Kies hoe jou goedere ons Johannesburg-pakhuis bereik, voeg versendingbesonderhede by en stuur ’n kwotasieversoek. SAPROLO bevestig beskikbaarheid en finale koste.",bk_warehouse:"SAPROLO-ontvangspakhuis",bk_destination:"Bestemming",bk_assurance:"Enige skatting is aanduidend. SAPROLO bevestig afhaalgebiede, afleweringsmetode en finale pryse.",bk_step1:"Versending",bk_step2:"Diens",bk_step3:"Vrag",bk_step4:"Ekstras",bk_step5:"Hersien",bk_step_count1:"Stap 1 van 5",bk_step_count2:"Stap 2 van 5",bk_step_count3:"Stap 3 van 5",bk_step_count4:"Stap 4 van 5",bk_step_count5:"Stap 5 van 5",bk_ship_title:"Wat stuur jy?",bk_ship_help:"Kies die opsie wat jou versending die beste beskryf.",bk_parcel_help:"Prys volgens afmetings en belasbare gewig",bk_bulk_help:"Prys volgens ton, vrag en voertuigvereistes",bk_continue:"Gaan voort →",bk_service_title:"Hoe bereik jou goedere ons?",bk_service_help:"Albei opsies vertrek vanaf die Johannesburg-pakhuis na Maputo.",bk_drop_summary:"Johannesburg-pakhuis → Maputo",bk_collect_label:"Haal asseblief by my adres af",bk_collect_summary:"Jou adres → pakhuis → Maputo",bk_collection_title:"Afhaalbesonderhede",bk_company:"Maatskappy (opsioneel)",bk_contact_person:"Naam van afhaalkontak",bk_collection_date:"Voorkeur-afhaaldatum",bk_pickup_address:"Volledige afhaaladres",bk_suburb_city:"Voorstad / stad",bk_pickup_zone:"Afhaalstad vir skatting",bk_access:"Toegangsinstruksies",bk_zone_note:"SAPROLO bevestig afhaaldekking. Stadsvlakafstand is slegs ’n skatting.",bk_route_label:"Jou roete",bk_delivery_confirm:"SAPROLO bevestig die afleweringsmetode by bestemming.",bk_back:"← Terug",bk_cargo_title:"Vertel ons van die vrag",bk_cargo_help:"Akkurate besonderhede help SAPROLO om die versending te beoordeel en ’n formele kwotasie op te stel.",bk_goods:"Goederebeskrywing",bk_total_weight:"Berekende totale werklike gewig",bk_load_type:"Vrag- / voertuigtipe",bk_loading:"Laaihulp benodig",bk_offloading:"Aflaaihulp benodig",bk_special_handling:"Spesiale hantering- of voertuigvereistes",bk_extras_title:"Bykomende dienste en skatting",bk_extras_help:"Opsionele dienste en fooie hang van beskikbaarheid en SAPROLO-bevestiging af.",bk_subject_confirm:"Prys en beskikbaarheid onderhewig aan bevestiging",bk_estimate_caveat:"Hierdie skatting gebruik die webwerf se huidige aanduidende tarieflogika. Reëls wat bevestig moet word, is nie by die subtotaal ingesluit nie. SAPROLO moet tariewe, afhaaldekking, versekering en bestemmingskoste bevestig. BTW en invoerbelasting is uitgesluit.",bk_customs_review:"SAPROLO sal kommersiële fakture, permitte en doeanedokumente handmatig nagaan. Hierdie skatting klar die goedere nie deur doeane nie.",bk_review:"Hersien versoek →",bk_review_title:"Hersien en stuur jou versoek",bk_review_help:"Gaan jou roete, vrag en skatting na. SAPROLO beoordeel die versoek en bevestig ’n formele kwotasie.",bk_customer_name:"Jou naam",bk_declaration:"Ek het die goedere akkuraat beskryf en verstaan dat beperkte goedere hersien moet word.",bk_email_notice:"Gaan voort om ’n voorbereide e-pos aan SAPROLO oop te maak. Die versoek word eers gestuur wanneer jy Send in jou e-posprogram druk; hierdie statiese webwerf stoor nog nie versoeke in ’n bedryfsdashboard nie.",bk_submit:"Berei kwotasieversoek-e-pos voor →",bk_review_route:"Roete",bk_review_service:"Dienskeuse",bk_review_collection:"Afhaalbesonderhede",bk_review_cargo:"Vrag",bk_review_extras:"Bykomende dienste",bk_review_estimate:"Aanduidende skatting",bk_review_pending:"Onderhewig aan bevestiging",bk_request_prepared:"Jou versoek-e-pos is gereed",bk_reference:"Versoekverwysing",bk_send_reminder:"Jou e-posprogram behoort met die versoekbesonderhede oop te maak. Druk Send om dit aan SAPROLO te stuur.",bk_email_fallback:"As geen e-posprogram oopgemaak het nie, gebruik hierdie skakel om die versoek-e-pos voor te berei.",bk_email_link:"Maak versoek-e-pos oop",bk_continue_booking:"Gaan voort met bespreking →",bk_estimated_freight:"Oorgrensvrag",bk_estimated_collection:"Afhaalrit na Johannesburg-pakhuis",bk_estimated_border:"Grens- en doeaneberaming",bk_estimated_extras:"Geselekteerde ekstras",bk_estimated_insurance:"Aanduidende versekeringsberaming",bk_estimated_transit:"Geskatte padafstand",bk_estimated_days:"Aanduidende vervoertyd",bk_pickup_other:"Ander / bevestig by SAPROLO",bk_route_phase1:"Fase 1-bestemming: Maputo, Mosambiek",bk_email_subject:"SAPROLO-kwotasieversoek",
    calc_service: "Kies diensopsie", calc_drop: "Ek lewer by SAPROLO-pakhuis af", calc_collect: "Tel by my perseel op",
    calc_drop_route: "Johannesburg-pakhuis → eindbestemming", calc_collect_route: "Jou adres → SAPROLO-pakhuis → eindbestemming",
    calc_collection_address: "Afhaaladres", calc_collection_placeholder: "Voer afhaaladres in", calc_collection_city: "Afhaalstad", calc_warehouse: "SAPROLO-pakhuis", calc_destination: "Eindbestemming",
    res_pickup_leg: "Afhaalrit na pakhuis",
    calc_from: "Van", calc_to: "Na", calc_l: "L (cm)", calc_w: "B (cm)", calc_h: "H (cm)", calc_qty: "Aantal",
    calc_kg: "Gewig per item (kg)", calc_val: "Goederewaarde (R)",
    calc_tons: "Hoeveelheid (Ton)", calc_cargo: "Kommoditeit",
    cg_coal: "Steenkool / Chroom / Minerale", cg_agri: "Bone / Graan / Landbou (Terugvrag)", cg_const: "Konstruksie / Staal / Sement",
    calc_diesel: "Kliënt verskaf diesel (Netto)", calc_backhaul: "Terugvrag-tarief",
    calc_exp: "Spoed", calc_frag: "Breekbaar", calc_ins: "Versekering", calc_btn: "Bereken Tarief",
    res_total: "Beraamde totaal", res_transit: "Vervoertyd", res_days: "dae",
    res_dist: "Afstand (padberaming)", res_cw: "Belasbare gewig", res_freight: "Vragkoste",
    res_rate_ton: "Tarief per ton", res_loads: "34t Kantelwa-vragte", res_inc: "Ingesluit", res_inc_val: "Trokke, drywers, tolhekke & instandhouding",
    res_diesel_lbl: "Diesel", res_diesel_net: "Deur kliënt verskaf (Netto)", res_route_type: "Tariefbasis",
    res_outbound: "Standaard uitgaande", res_back_leg: "Terugvrag (Backhaul)",
    res_collect: "Deur-opteldiens", res_drop: "Pakhuis-aflaai", res_free: "Gratis",
    res_border: "Grens- & doeanehantering", res_extras: "Spoed / breekbaar", res_ins: "Versekering",
    res_note: "Aanduidende skatting BTW en heffings uitgesluit. Finale kwotasie word deur ons span bevestig.",
    res_note_bulk: "Gekalibreer op 34t-korridortariewe (trokke, drywers, tolhekke & grensfooie ingesluit; produkklaring & diesel volgens keuse).",
    res_book: "Bespreek hierdie vrag →",
    err_same: "Oorsprong en bestemming moet verskil.",
    // Features & Home sections
    f1_t: "Verkryging", f1_d: "Gekeurde verskaffers, beste prys",
    f2_t: "Voorsiening", f2_d: "Aankope vir enige projek",
    f3_t: "Logistiek", f3_d: "Vrag, doeane & berging",
    f4_t: "Aflewering", f4_d: "Van optel tot by jou deur",
    why_tag: "Waarom SAPROLO", why_h2: "Wanneer voorraad stop, stop besigheid.",
    why_p: "'n Ontbrekende onderdeel of 'n vertraagde vrag kos elke uur geld. Ons sorg vir die opspoor, aankoop en vervoer van wat jy nodig het, sodat jy op jou besigheid kan fokus.",
    why_c1: "Ons verstaan jou bedryf voordat ons kwoteer",
    why_c2: "Doeaneklaring by Lebombo / Ressano Garcia ingesluit",
    why_c3: "Gratis aflaai by ons pakhuis, of ons tel op",
    why_c4: "Gemeet aan wat ons lewer, nie wat ons belowe nie",
    why_btn: "Oor ons →",
    how_tag: "Hoe dit werk", how_h2: "Van versoek tot voordeur",
    s1_t: "Versoek", s1_d: "Vertel ons wat jy nodig het, of kry 'n direkte skatting.",
    s2_t: "Verkry", s2_d: "Ons vind, kontroleer en koop die goedere vir jou.",
    s3_t: "Versend & klaar", s3_d: "Padvrag, dokumentasie en grensklaring.",
    s4_t: "Lewer af", s4_d: "Tot by jou deur of perseel, met afleweringsbewys.",
    cor_tag: "Die Maputo-korridor", cor_h2: "Die kortste roete vanaf Gauteng na die see",
    cor_p: "Ons ry langs een van Suider-Afrika se besigste handelsroetes, die N4, wat Suid-Afrika se nywerheidshartland met die Maputo-hawe verbind.",
    st1: "Gauteng-kern", st2: "N4-tolroete", st3: "SA grenspos", st4: "MZ grenspos", st5: "Hawe & stad",
    fc1: "Johannesburg na Maputo per pad", fc2_b: "1 grens", fc2: "Klaring vir jou hanteer", fc3_b: "Hawetoegang", fc3: "Diepwaterhawe van Maputo",
    ind_tag: "Bedrywe", ind_h2: "Wat ons vervoer",
    in1: "Boumateriaal", in2: "Myntoerusting", in3: "Elektries & sonkrag", in4: "Landbou", in5: "Voertuigonderdele", in6: "Voedsel & drank", in7: "PBT & gereedskap", in8: "Kleinhandelvoorraad", in9: "Masjinerie",
    cmp_tag: "Nakoming", cmp_h2: "Papierwerk, uitgesorteer",
    cm1: "Doeaneklaring", cm2: "Invoer- & uitvoerdokumente", cm3: "Contra Marca (MZ)", cm4: "SAOG-sertifikate", cm5: "Permitte", cm6: "Belasbaar & belastingvry", cm7: "Vragversekering",
    cta_h2: "Vertel ons wat jy nodig het. Ons hanteer die res.", cta_p: "Kry 'n oplossing en 'n prys. Geen verpligting nie.",
    cta_b1: "Kry 'n Kwotasie →", cta_b2: "WhatsApp ons",
    // About
    ab_tag: "Oor ons", ab_h1: "Ons verbind twee ekonomieë", ab_bc: "Tuis › Oor Ons",
    ab_who_tag: "Wie ons is", ab_who_h2: "Jou verkrygings- en logistieke vennoot",
    ab_who_p1: "SAPROLO is 'n verkrygings- en logistieke maatskappy wat tussen Suid-Afrika en Mosambiek werk. Ons help besighede, projekte en individue om produkte te verkry, veilig oor die grens te vervoer en af te lewer waar dit nodig is.",
    ab_who_p2: "Ons werk sentreer rondom die Maputo-ontwikkelingskorridor, een van die besigste handelsroetes in Suider-Afrika wat Gauteng met die Maputo-hawe verbind.",
    ab_c1: "Betroubaar, deursigtig en betyds", ab_c2: "Plaaslike spanne aan albei kante van die grens", ab_c3: "Aangedryf deur Clapsa",
    ab_st1: "Lande bedien", ab_st2: "Stede gedek", ab_st3: "Geïntegreerde dienste", ab_st4: "Punt van verantwoordelikheid",
    ab_val_tag: "Ons waardes", ab_val_h2: "Hoe ons werk",
    ab_m_t: "Missie", ab_m_d: "Om oorgrenshandel tussen Suid-Afrika en Mosambiek eenvoudig, betroubaar en bekostigbaar te maak, van verkryging tot aflewering.",
    ab_v_t: "Visie", ab_v_d: "Om die mees betroubare verkrygings- en logistieke vennoot op die Maputo-korridor te wees.",
    ab_v1_t: "Aflewering eerste", ab_v1_d: "Gemeet aan wat gelewer word, nie wat belowe word nie.",
    ab_v2_t: "Eienaarskap", ab_v2_d: "Een span aanvaar verantwoordelikheid van begin tot einde.",
    ab_v3_t: "Deursigtigheid", ab_v3_d: "Duidelike pryse en eerlike tydlyne.",
    ab_v4_t: "Veiligheid", ab_v4_d: "Jou vrag word met sorg hanteer en verseker.",
    ab_band_h2: "Kom ons werk saam", ab_band_p: "Vertel ons wat jy vervoer wil hê.", ab_band_btn: "Kontak ons →",
    // Services
    sv_tag: "Dienste", sv_h1: "Alles wat jou voorsieningsketting nodig het", sv_bc: "Tuis › Dienste",
    sv1_tag: "01 · Verkryging", sv1_h2: "Die regte produkte teen die regte prys",
    sv1_p: "Ons vind en keur verskaffers in Suid-Afrika en verder, vergelyk pryse en kontroleer gehalte voordat enigiets versend word.",
    sv1_c1: "Verskaffersoektog & verifikasie", sv1_c2: "Prysonderhandeling", sv1_c3: "Gehalte-inspeksie",
    sv2_tag: "02 · Voorsiening", sv2_h2: "Aankope vir besighede & projekte",
    sv2_p: "Boumateriaal, toerusting, kleinhandelvoorraad of onderdele. Ons koop, konsolideer en voorsien namens jou.",
    sv2_c1: "Grootmaat- en projekaankope", sv2_c2: "Bestellingkonsolidasie", sv2_c3: "Geskeduleerde leweringskontrakte",
    sv3_tag: "03 · Logistiek", sv3_h2: "Oorgrensvrag & doeane",
    sv3_p: "Volle en deelladings per pad, pakhuisberging en doeaneklaring deur die Lebombo / Ressano Garcia-grenspos.",
    sv3_c1: "FTL- & LTL-padvrag", sv3_c2: "Doeaneklaring & dokumentasie", sv3_c3: "Veilige pakhuisberging",
    sv4_tag: "04 · Aflewering", sv4_h2: "Optel & laaste-myl aflewering",
    sv4_p: "Laai jou goedere by ons pakhuis af of laat ons dit optel. Ons lewer af by huise, winkels en projekterreine.",
    sv4_c1: "Deur-tot-deur opteldiens", sv4_c2: "Spoedopsies", sv4_c3: "Afleweringsbewys", sv4_btn: "Kry 'n kwotasie →",
    // Quote
    qt_tag: "Vragbespreking", qt_h1: "Vragkwotasie en bespreking", qt_bc: "Vertel ons van jou versending",
    qt_how_tag: "Hoe pryse werk", qt_how_h2: "Deursigtige, billike tariewe",
    qt_how_p: "Jou tarief is gebaseer op padafstand en belasbare gewig, wat die hoogste is van die werklike gewig en die volumetriese gewig (L × B × H ÷ 5000).",
    qt_c1: "Gratis aflaai by ons pakhuis", qt_c2: "Optel word afsonderlik volgens afstand bereken", qt_c3: "Grens- en doeanehantering ingesluit vir oorgrensroetes", qt_c4: "Opsionele spoeddiens, breekbare hantering en versekering",
    qt_note: "Skattings sluit BTW en invoerbelasting uit. Ons span sal die finale kwotasie bevestig.",
    // Contact
    ct_tag: "Kontak", ct_h1: "Kom ons praat logistiek", ct_bc: "Tuis › Kontak",
    ct_get_tag: "Kontak ons", ct_get_h2: "Ons antwoord binne een werksdag",
    ct_phone_lbl: "Telefoon / WhatsApp", ct_email_lbl: "E-pos",
    cf_title: "Stuur 'n boodskap", cf_name: "Naam", cf_phone: "Telefoon", cf_email: "E-pos", cf_service: "Diens",
    cf_opt1: "Logistiek / Vrag", cf_opt2: "Verkryging (Sourcing)", cf_opt3: "Voorsiening / Aankope", cf_opt4: "Aflewering",
    cf_msg: "Boodskap", cf_btn: "Stuur Boodskap",
    cf_thanks_h3: "Dankie!", cf_thanks_p: "Ons het jou boodskap ontvang en sal binnekort met jou in verbinding tree.",
    cf_prefill: (r, e) => `Hallo, ek wil graag 'n besending bespreek: ${r} (aanlyn skatting R ${e}).`
  }
};

// Additional strings for the booking app, tracking page and platform home page.
Object.assign(I18N.en, {
  book_container: "Container (FCL/LCL)", book_container_help: "Coming soon: contact us for container pricing",
  book_drop_help: "You bring the goods to us in Johannesburg.", book_collect_help: "We pick up from your premises first.",
  book_route_warehouse: "Johannesburg warehouse", book_route_maputo: "Maputo", book_route_your_address: "Your address", book_route_warehouse_short: "Warehouse",
  book_route_title: "Route and collection", book_route_help: "Tell us where the goods are and where they should go.",
  book_warehouse_value: "Johannesburg, South Africa",
  city_johannesburg: "Johannesburg", city_pretoria: "Pretoria", city_mbombela_nelspruit: "Mbombela (Nelspruit)", city_polokwane: "Polokwane",
  city_durban: "Durban", city_bloemfontein: "Bloemfontein", city_gqeberha: "Gqeberha", city_cape_town: "Cape Town",
  book_delivery_title: "Delivery details", book_delivery_address: "Delivery address", book_delivery_city: "Delivery city / area",
  book_delivery_contact: "Recipient name (optional)", book_delivery_phone: "Recipient phone (optional)", book_delivery_notes: "Delivery notes",
  book_ph_address: "Street, building, suburb", book_ph_city: "e.g. Maputo, Matola", book_ph_notes: "Landmark, access instructions…", book_ph_access: "Gate code, contact at gate…",
  book_goods_ph: "e.g. 10 pallets of construction cement",
  book_items: "Number of items / boxes", book_weight_box: "Weight per box (kg)",
  book_actual_total: "Actual total:", book_volumetric_total: "Volumetric total:",
  book_select_review: "Select for review", book_side_tipper: "Side tipper", book_flatbed: "Flatbed", book_tautliner: "Tautliner", book_other_advise: "Other / advise",
  book_your_request: "Your request", book_route: "Route", book_service: "Service", book_delivery: "Delivery method", book_cargo: "Cargo",
  book_goods_short: "Goods", book_extras: "Extras", book_collection: "Collection", book_delivery_address_label: "Delivery address",
  book_estimate_label: "Indicative estimate", book_subject_confirm: "(subject to confirmation)",
  book_notice: "Submitting sends your request to SAPROLO. You will receive an email acknowledgement with your reference number. The estimate is indicative until SAPROLO reviews the shipment.",
  book_send: "Send quote request →", book_sending: "Sending…",
  book_received_title: "Request received", book_received_text: "Thank you. SAPROLO will review your shipment and send a formal quotation.",
  book_keep_reference: "Keep your reference. You can check progress on the tracking page with your email address.",
  book_track_request: "Track this request →",
  book_declaration_alert: "Please confirm the goods declaration before sending.",
  book_network_error: "Network error. Please check your connection and try again.",
  est_title: "Indicative estimate", est_sub: "Updates as you fill in the form", est_subtotal: "Estimated subtotal",
  est_note: "Indicative only. Pending line items are excluded. VAT, import duties and customs charges are excluded. SAPROLO must confirm the final price.",
  est_transit: "{min}–{max} days transit", est_distance: "{km} km road",
  est_option_title: "Two service options",
  est_option_a: "Option A: Johannesburg warehouse → Maputo.",
  est_option_b: "Option B: Your address → Johannesburg warehouse → Maputo. Collection is priced separately.",
  line_freight: "Cross-border freight", line_chargeable: "Chargeable weight", line_collection: "Collection from {city}",
  line_border: "Border & customs allowance", line_extras: "Express / fragile handling", line_insurance: "Insurance allowance",
  line_handling: "Warehouse handling", line_destination: "Destination delivery / handling", line_pending: "Subject to confirmation",
  line_rate_per_ton: "Rate per ton", line_loads: "{truck}t truck loads", line_diesel: "Diesel (client does not supply)",
  line_km: "{km} km to warehouse", line_weight: "{chargeable} kg (actual {actual} kg · volumetric {volumetric} kg)",
  line_rate: "R {rate} / t", line_loads_detail: "{loads} load(s) for {tons} t",
  delivery_door: "Door delivery", delivery_point: "Collection at SAPROLO point",
  trk_tag: "Shipment tracking", trk_h1: "Where is my shipment?", trk_p: "Enter your reference number and the email used on the request.",
  trk_reference: "Reference number", trk_email: "Email on the request", trk_btn: "Track shipment →",
  trk_required: "Please enter both your reference number and email.", trk_notfound: "No shipment found for that reference and email.",
  trk_route: "Route", trk_goods: "Goods", trk_amount: "Amount", trk_updated: "Last update", trk_progress: "Progress",
  trk_indicative: "(indicative estimate)", trk_quoted: "(quoted)",
  platform_tag: "The SAPROLO platform", platform_title: "Book, track and manage in one place",
  platform_book: "Book freight", platform_book_sub: "Parcel, pallet or bulk · instant estimate",
  platform_track: "Track a shipment", platform_track_sub: "Reference number and email",
  platform_admin: "Operations portal", platform_admin_sub: "Quotes, rates and shipment status",
  platform_route: "Johannesburg warehouse → Maputo", platform_route_sub: "Option A: you deliver to us · Option B: we collect from you",
  home_booking_tag: "Freight booking", home_booking_h2: "Plan, price and book your shipment",
  home_booking_p: "The full booking wizard: choose warehouse drop-off or collection, get a live estimate and send the request to SAPROLO.",
  home_tracking_tag: "Shipment tracking", home_tracking_h2: "Where is my shipment?",
  home_tracking_p: "Check progress with your reference number and the email used on the request.",
  home_ops_tag: "Operations", home_ops_h2: "The staff side of the platform",
  home_ops_p: "Review quote requests, issue formal quotations, update shipment statuses and manage the rates used by the pricing engine.",
  home_ops_btn: "Open operations dashboard →"
});

Object.assign(I18N.pt, {
  book_container: "Contentor (FCL/LCL)", book_container_help: "Em breve: contacte-nos para preços de contentores",
  book_drop_help: "Traz a mercadoria até nós em Joanesburgo.", book_collect_help: "Primeiro recolhemos nas suas instalações.",
  book_route_warehouse: "Armazém de Joanesburgo", book_route_maputo: "Maputo", book_route_your_address: "A sua morada", book_route_warehouse_short: "Armazém",
  book_route_title: "Rota e recolha", book_route_help: "Diga-nos onde está a mercadoria e para onde deve ir.",
  book_warehouse_value: "Joanesburgo, África do Sul",
  city_johannesburg: "Joanesburgo", city_pretoria: "Pretória", city_mbombela_nelspruit: "Mbombela (Nelspruit)", city_polokwane: "Polokwane",
  city_durban: "Durban", city_bloemfontein: "Bloemfontein", city_gqeberha: "Gqeberha", city_cape_town: "Cidade do Cabo",
  book_delivery_title: "Detalhes da entrega", book_delivery_address: "Morada de entrega", book_delivery_city: "Cidade / zona de entrega",
  book_delivery_contact: "Nome do destinatário (opcional)", book_delivery_phone: "Telefone do destinatário (opcional)", book_delivery_notes: "Notas de entrega",
  book_ph_address: "Rua, edifício, bairro", book_ph_city: "ex.: Maputo, Matola", book_ph_notes: "Ponto de referência, instruções de acesso…", book_ph_access: "Código do portão, contacto à entrada…",
  book_goods_ph: "ex.: 10 paletes de cimento",
  book_items: "Número de itens / caixas", book_weight_box: "Peso por caixa (kg)",
  book_actual_total: "Total real:", book_volumetric_total: "Total volumétrico:",
  book_select_review: "Selecionar para revisão", book_side_tipper: "Basculante lateral", book_flatbed: "Plataforma", book_tautliner: "Lona", book_other_advise: "Outro / a indicar",
  book_your_request: "O seu pedido", book_route: "Rota", book_service: "Serviço", book_delivery: "Método de entrega", book_cargo: "Carga",
  book_goods_short: "Mercadoria", book_extras: "Extras", book_collection: "Recolha", book_delivery_address_label: "Morada de entrega",
  book_estimate_label: "Estimativa indicativa", book_subject_confirm: "(sujeito a confirmação)",
  book_notice: "Ao enviar, o pedido é enviado à SAPROLO. Receberá um email de confirmação com o número de referência. A estimativa é indicativa até a SAPROLO rever o envio.",
  book_send: "Enviar pedido de cotação →", book_sending: "A enviar…",
  book_received_title: "Pedido recebido", book_received_text: "Obrigado. A SAPROLO irá rever o envio e enviar uma cotação formal.",
  book_keep_reference: "Guarde a referência. Pode acompanhar o estado na página de rastreio com o seu email.",
  book_track_request: "Rastrear este pedido →",
  book_declaration_alert: "Confirme a declaração da mercadoria antes de enviar.",
  book_network_error: "Erro de rede. Verifique a ligação e tente novamente.",
  est_title: "Estimativa indicativa", est_sub: "Atualiza à medida que preenche o formulário", est_subtotal: "Subtotal estimado",
  est_note: "Apenas indicativo. As linhas pendentes não estão incluídas. IVA, direitos de importação e desembaraço aduaneiro não incluídos. A SAPROLO deve confirmar o preço final.",
  est_transit: "{min}–{max} dias de trânsito", est_distance: "{km} km por estrada",
  est_option_title: "Duas opções de serviço",
  est_option_a: "Opção A: Armazém de Joanesburgo → Maputo.",
  est_option_b: "Opção B: A sua morada → Armazém de Joanesburgo → Maputo. A recolha é calculada separadamente.",
  line_freight: "Frete transfronteiriço", line_chargeable: "Peso taxável", line_collection: "Recolha em {city}",
  line_border: "Fronteira e desembaraço", line_extras: "Expresso / carga frágil", line_insurance: "Seguro",
  line_handling: "Manuseamento no armazém", line_destination: "Entrega / manuseamento no destino", line_pending: "Sujeito a confirmação",
  line_rate_per_ton: "Tarifa por tonelada", line_loads: "Cargas de camião {truck}t", line_diesel: "Diesel (cliente não fornece)",
  line_km: "{km} km até ao armazém", line_weight: "{chargeable} kg (real {actual} kg · volumétrico {volumetric} kg)",
  line_rate: "R {rate} / t", line_loads_detail: "{loads} carga(s) para {tons} t",
  delivery_door: "Entrega ao domicílio", delivery_point: "Recolha no ponto SAPROLO",
  trk_tag: "Rastreio de envio", trk_h1: "Onde está o meu envio?", trk_p: "Introduza a referência e o email usado no pedido.",
  trk_reference: "Número de referência", trk_email: "Email do pedido", trk_btn: "Rastrear envio →",
  trk_required: "Introduza a referência e o email.", trk_notfound: "Envio não encontrado para essa referência e email.",
  trk_route: "Rota", trk_goods: "Mercadoria", trk_amount: "Valor", trk_updated: "Última atualização", trk_progress: "Progresso",
  trk_indicative: "(estimativa indicativa)", trk_quoted: "(cotado)",
  platform_tag: "A plataforma SAPROLO", platform_title: "Reserve, rastreie e faça a gestão num só lugar",
  platform_book: "Reservar frete", platform_book_sub: "Encomenda, palete ou granel · estimativa instantânea",
  platform_track: "Rastrear envio", platform_track_sub: "Número de referência e email",
  platform_admin: "Portal de operações", platform_admin_sub: "Cotações, tarifas e estado dos envios",
  platform_route: "Armazém de Joanesburgo → Maputo", platform_route_sub: "Opção A: entrega no armazém · Opção B: recolha no cliente",
  home_booking_tag: "Reserva de frete", home_booking_h2: "Planeie, calcule e reserve o seu envio",
  home_booking_p: "O assistente completo: escolha entrega no armazém ou recolha, veja a estimativa em tempo real e envie o pedido à SAPROLO.",
  home_tracking_tag: "Rastreio de envio", home_tracking_h2: "Onde está o meu envio?",
  home_tracking_p: "Consulte o estado com a referência e o email usado no pedido.",
  home_ops_tag: "Operações", home_ops_h2: "O lado da equipa da plataforma",
  home_ops_p: "Reveja pedidos, emita cotações formais, atualize estados e faça a gestão das tarifas usadas pelo motor de preços.",
  home_ops_btn: "Abrir painel de operações →"
});

Object.assign(I18N.af, {
  book_container: "Houer (FCL/LCL)", book_container_help: "Binnekort: kontak ons vir houerpryse",
  book_drop_help: "Jy bring die goedere na ons in Johannesburg.", book_collect_help: "Ons tel eers by jou perseel op.",
  book_route_warehouse: "Johannesburg-pakhuis", book_route_maputo: "Maputo", book_route_your_address: "Jou adres", book_route_warehouse_short: "Pakhuis",
  book_route_title: "Roete en afhaal", book_route_help: "Vertel ons waar die goedere is en waarheen dit moet.",
  book_warehouse_value: "Johannesburg, Suid-Afrika",
  city_johannesburg: "Johannesburg", city_pretoria: "Pretoria", city_mbombela_nelspruit: "Mbombela (Nelspruit)", city_polokwane: "Polokwane",
  city_durban: "Durban", city_bloemfontein: "Bloemfontein", city_gqeberha: "Gqeberha", city_cape_town: "Kaapstad",
  book_delivery_title: "Afleweringsbesonderhede", book_delivery_address: "Afleweringsadres", book_delivery_city: "Afleweringsstad / area",
  book_delivery_contact: "Ontvanger se naam (opsioneel)", book_delivery_phone: "Ontvanger se telefoon (opsioneel)", book_delivery_notes: "Afleweringsnotas",
  book_ph_address: "Straat, gebou, voorstad", book_ph_city: "bv. Maputo, Matola", book_ph_notes: "Landmerk, toegangsinstruksies…", book_ph_access: "Heikode, kontak by die hek…",
  book_goods_ph: "bv. 10 palette konstruksiesement",
  book_items: "Aantal items / bokse", book_weight_box: "Gewig per boks (kg)",
  book_actual_total: "Werklike totaal:", book_volumetric_total: "Volumetriese totaal:",
  book_select_review: "Kies vir hersiening", book_side_tipper: "Kantelwa", book_flatbed: "Platbed", book_tautliner: "Seilwa", book_other_advise: "Ander / adviseer",
  book_your_request: "Jou versoek", book_route: "Roete", book_service: "Diens", book_delivery: "Afleweringsmetode", book_cargo: "Vrag",
  book_goods_short: "Goedere", book_extras: "Ekstras", book_collection: "Afhaal", book_delivery_address_label: "Afleweringsadres",
  book_estimate_label: "Aanduidende skatting", book_subject_confirm: "(onderhewig aan bevestiging)",
  book_notice: "Deur te stuur word jou versoek aan SAPROLO gestuur. Jy sal 'n e-posbevestiging met jou verwysingsnommer ontvang. Die skatting is aanduidend totdat SAPROLO die versending hersien.",
  book_send: "Stuur kwotasieversoek →", book_sending: "Stuur…",
  book_received_title: "Versoek ontvang", book_received_text: "Dankie. SAPROLO sal jou versending hersien en 'n formele kwotasie stuur.",
  book_keep_reference: "Hou jou verwysing. Jy kan vordering op die volgbladsy met jou e-pos nagaan.",
  book_track_request: "Volg hierdie versoek →",
  book_declaration_alert: "Bevestig asseblief die goedereverklaring voordat jy stuur.",
  book_network_error: "Netwerkfout. Kyk jou verbinding en probeer weer.",
  est_title: "Aanduidende skatting", est_sub: "Dateer op soos jy die vorm invul", est_subtotal: "Geskatte subtotaal",
  est_note: "Slegs aanduidend. Hangende reëls is uitgesluit. BTW, invoerbelasting en doeane is uitgesluit. SAPROLO moet die finale prys bevestig.",
  est_transit: "{min}–{max} dae vervoertyd", est_distance: "{km} km pad",
  est_option_title: "Twee diensopsies",
  est_option_a: "Opsie A: Johannesburg-pakhuis → Maputo.",
  est_option_b: "Opsie B: Jou adres → Johannesburg-pakhuis → Maputo. Afhaal word afsonderlik bereken.",
  line_freight: "Oorgrensvrag", line_chargeable: "Belasbare gewig", line_collection: "Afhaal by {city}",
  line_border: "Grens en doeane", line_extras: "Spoed / breekbare hantering", line_insurance: "Versekering",
  line_handling: "Pakhuis-hantering", line_destination: "Aflewering / hantering by bestemming", line_pending: "Onderhewig aan bevestiging",
  line_rate_per_ton: "Tarief per ton", line_loads: "{truck}t trokvragte", line_diesel: "Diesel (kliënt verskaf nie)",
  line_km: "{km} km na pakhuis", line_weight: "{chargeable} kg (werklik {actual} kg · volumetries {volumetric} kg)",
  line_rate: "R {rate} / t", line_loads_detail: "{loads} vrag(te) vir {tons} t",
  delivery_door: "Aflewering by adres", delivery_point: "Afhaal by SAPROLO-punt",
  trk_tag: "Versendingvolging", trk_h1: "Waar is my versending?", trk_p: "Voer jou verwysing en die e-pos op die versoek in.",
  trk_reference: "Verwysingsnommer", trk_email: "E-pos op die versoek", trk_btn: "Volg versending →",
  trk_required: "Voer asseblief die verwysing en e-pos in.", trk_notfound: "Geen versending vir daardie verwysing en e-pos gevind nie.",
  trk_route: "Roete", trk_goods: "Goedere", trk_amount: "Bedrag", trk_updated: "Laaste opdatering", trk_progress: "Vordering",
  trk_indicative: "(aanduidende skatting)", trk_quoted: "(gekwoteer)",
  platform_tag: "Die SAPROLO-platform", platform_title: "Bespreek, volg en bestuur op een plek",
  platform_book: "Bespreek vrag", platform_book_sub: "Pakket, palet of grootmaat · onmiddellike skatting",
  platform_track: "Volg 'n versending", platform_track_sub: "Verwysingsnommer en e-pos",
  platform_admin: "Bedryfsportaal", platform_admin_sub: "Kwotasies, tariewe en versendingstatus",
  platform_route: "Johannesburg-pakhuis → Maputo", platform_route_sub: "Opsie A: lewer by pakhuis · Opsie B: ons haal by jou af",
  home_booking_tag: "Vragbespreking", home_booking_h2: "Beplan, bereken en bespreek jou versending",
  home_booking_p: "Die volledige besprekingsassistent: kies pakhuis-aflaai of afhaal, sien die lewende skatting en stuur die versoek aan SAPROLO.",
  home_tracking_tag: "Versendingvolging", home_tracking_h2: "Waar is my versending?",
  home_tracking_p: "Kyk die status met jou verwysing en die e-pos op die versoek.",
  home_ops_tag: "Bedryf", home_ops_h2: "Die span se kant van die platform",
  home_ops_p: "Hersien versoeke, stuur formele kwotasies, dateer statusse op en bestuur die tariewe wat die prysenjin gebruik.",
  home_ops_btn: "Open bedryfsdashboard →"
});

// Shipment status labels and customer messages.
const STATUS_I18N = {
  en: {
    received: ["Request received", "Your request was received."],
    under_review: ["Under review", "SAPROLO is reviewing your shipment."],
    quote_sent: ["Quote sent", "Your formal quotation has been sent."],
    awaiting_confirmation: ["Awaiting confirmation / payment", "Awaiting your confirmation or payment."],
    collection_scheduled: ["Collection scheduled", "Your collection has been scheduled."],
    collected: ["Collected", "Your goods have been collected."],
    received_at_warehouse: ["Received at warehouse", "Your goods are at the Johannesburg warehouse."],
    ready_for_dispatch: ["Ready for dispatch", "Your shipment is ready to depart."],
    in_transit: ["In transit", "Your shipment is on the way."],
    at_destination: ["At destination", "Your shipment has arrived in Maputo."],
    out_for_delivery: ["Out for delivery", "Your shipment is out for delivery."],
    delivered: ["Delivered / collected", "Your shipment has been delivered."],
    on_hold: ["On hold / exception", "Your shipment is on hold. SAPROLO will contact you."],
    cancelled: ["Cancelled", "This request was cancelled."]
  },
  pt: {
    received: ["Pedido recebido", "O seu pedido foi recebido."],
    under_review: ["Em análise", "A SAPROLO está a analisar o envio."],
    quote_sent: ["Cotação enviada", "A sua cotação formal foi enviada."],
    awaiting_confirmation: ["A aguardar confirmação / pagamento", "A aguardar a sua confirmação ou pagamento."],
    collection_scheduled: ["Recolha agendada", "A sua recolha foi agendada."],
    collected: ["Recolhido", "A mercadoria foi recolhida."],
    received_at_warehouse: ["Recebido no armazém", "A mercadoria está no armazém de Joanesburgo."],
    ready_for_dispatch: ["Pronto para expedição", "O envio está pronto para partir."],
    in_transit: ["Em trânsito", "O envio está a caminho."],
    at_destination: ["No destino", "O envio chegou a Maputo."],
    out_for_delivery: ["Em entrega", "O envio está em entrega."],
    delivered: ["Entregue / recolhido", "O envio foi entregue."],
    on_hold: ["Em espera / exceção", "O envio está em espera. A SAPROLO entrará em contacto."],
    cancelled: ["Cancelado", "Este pedido foi cancelado."]
  },
  af: {
    received: ["Versoek ontvang", "Jou versoek is ontvang."],
    under_review: ["Word hersien", "SAPROLO hersien jou versending."],
    quote_sent: ["Kwotasie gestuur", "Jou formele kwotasie is gestuur."],
    awaiting_confirmation: ["Wag op bevestiging / betaling", "Wag op jou bevestiging of betaling."],
    collection_scheduled: ["Afhaal geskeduleer", "Jou afhaal is geskeduleer."],
    collected: ["Opgetel", "Die goedere is opgetel."],
    received_at_warehouse: ["By pakhuis ontvang", "Die goedere is by die Johannesburg-pakhuis."],
    ready_for_dispatch: ["Gereed vir versending", "Die versending is gereed om te vertrek."],
    in_transit: ["Onderweg", "Die versending is op pad."],
    at_destination: ["By bestemming", "Die versending het in Maputo aangekom."],
    out_for_delivery: ["Op pad vir aflewering", "Die versending word afgelewer."],
    delivered: ["Afgelewer / opgetel", "Die versending is afgelewer."],
    on_hold: ["Op wag / uitsondering", "Die versending is op wag. SAPROLO sal kontak."],
    cancelled: ["Gekanselleer", "Hierdie versoek is gekanselleer."]
  }
};
for (const [code, entries] of Object.entries(STATUS_I18N)) {
  for (const [key, [label, message]] of Object.entries(entries)) {
    I18N[code][`status_${key}`] = label;
    I18N[code][`status_${key}_msg`] = message;
  }
}

// Premium positioning and the six-service catalogue (overrides earlier copy).
Object.assign(I18N.en, {
  hero_tag: "Shopping, procurement & logistics",
  hero_h1_top: "One concierge for", rotWords: ["shopping", "procurement", "logistics", "delivery"],
  hero_h1_bot: "between South Africa and Mozambique.",
  hero_lead: "For clients who expect five-star convenience: we source, buy, consolidate, clear and deliver to your door in Mozambique. One trusted coordinator, from your first message to proof of delivery.",
  hero_btn1: "Our services →", hero_btn2: "Request a private quote",
  platform_tag: "Your SAPROLO portal", platform_title: "Book, track and manage in one place",
  platform_book: "Request a shipment", platform_book_sub: "Parcel, pallet or bulk · instant estimate",
  platform_route_sub: "We collect in South Africa and deliver in Mozambique",
  f1_t: "Procurement & Sourcing", f1_d: "We find suppliers, request quotes and buy on your behalf.",
  f2_t: "Shopping Logistics", f2_d: "We shop in South Africa, receive, store and deliver to Mozambique.",
  f3_t: "Cross-Border Freight", f3_d: "Road freight and deliveries between South Africa and Mozambique.",
  f4_t: "Cargo Consolidation", f4_d: "Purchases from different suppliers combined into one shipment.",
  f5_t: "Warehousing & Storage", f5_d: "Temporary storage, receiving, stock management and dispatch.",
  f6_t: "Customs & Import Support", f6_d: "Import documentation and customs-clearance coordination.",
  why_h2: "Your time is the scarce resource.",
  why_p: "Finding suppliers, comparing prices, crossing the border and chasing documents takes days. We do it for you, so you can focus on what matters.",
  why_c1: "Vetted suppliers and negotiated prices", why_c2: "Discreet handling of high-value purchases",
  why_c3: "Secure warehousing in Johannesburg", why_c4: "Customs partners and insured delivery",
  s1_t: "Share your list", s1_d: "Send your shopping list or supplier details by WhatsApp or the quote form.",
  s2_t: "We source & buy", s2_d: "We verify suppliers, negotiate and purchase on your behalf.",
  s3_t: "Consolidate & ship", s3_d: "We combine your purchases and move them across the border.",
  s4_t: "Clear & deliver", s4_d: "Customs handled and delivered to your door in Mozambique.",
  pc_tag: "Private client service", pc_h2: "For clients who expect five-star convenience",
  pc_p: "You may not know Johannesburg, the suppliers, or who to trust with your purchases. That is our job. We shop, verify, consolidate, clear and deliver to your door in Mozambique while you deal with one coordinator.",
  pc_c1: "We go where you'd rather not: suppliers and warehouses in Johannesburg",
  pc_c2: "Discreet handling of high-value purchases", pc_c3: "Consolidated shipments from multiple stores and suppliers",
  pc_c4: "Customs, insurance and delivery coordinated for you", pc_btn: "Speak to a coordinator →",
  pc_card_title: "One coordinator. Complete discretion.", pc_card_text: "From your first WhatsApp message to proof of delivery, the same team owns your order.",
  pc_card1: "Sandton & Cape Town shopping", pc_card2: "Secure storage in Johannesburg", pc_card3: "Delivery throughout Mozambique",
  in1: "Luxury retail & personal shopping", in2: "High-value electronics", in3: "Home & interior", in4: "Chemicals (subject to approval)",
  mb_book: "Book", mb_track: "Track", mb_whatsapp: "WhatsApp",
  sv_h1: "Shopping, procurement and logistics – done for you",
  sv1_tag: "01 · Procurement & Sourcing", sv1_h2: "We find, verify and buy", sv1_p: "Tell us what you need. We find suppliers, request quotations, compare and purchase on your behalf.",
  sv1_c1: "Supplier search & verification", sv1_c2: "Price negotiation", sv1_c3: "Quality checks",
  sv2_tag: "02 · Shopping Logistics", sv2_h2: "Shop in South Africa, delivered to Mozambique", sv2_p: "From Sandton boutiques to specialist suppliers: we receive, store and deliver your purchases to Mozambique.",
  sv2_c1: "Personal shopping & errands", sv2_c2: "Receiving & storage", sv2_c3: "Delivery to Mozambique",
  sv3_tag: "03 · Cross-Border Freight", sv3_h2: "Road freight between SA and Mozambique", sv3_p: "Full and part loads by road, with the border handled by our customs partners.",
  sv3_c1: "FTL & LTL road freight", sv3_c2: "Border coordination", sv3_c3: "Secure cargo handling",
  sv4_tag: "04 · Cargo Consolidation", sv4_h2: "Many purchases, one shipment", sv4_p: "We combine orders from different suppliers into one consolidated shipment, saving time and freight.",
  sv4_c1: "Multi-supplier consolidation", sv4_c2: "Order checking", sv4_c3: "One shipment, one reference",
  sv5_tag: "05 · Warehousing & Storage", sv5_h2: "A secure base in Johannesburg", sv5_p: "Temporary storage, receiving, stock management and dispatch while your goods wait for the next load.",
  sv5_c1: "Short & long-term storage", sv5_c2: "Stock management", sv5_c3: "Dispatch preparation",
  sv6_tag: "06 · Customs & Import Support", sv6_h2: "Paperwork handled through partners", sv6_p: "Import documentation and customs-clearance coordination through appropriate partners. We keep you informed at each step.",
  sv6_c1: "Import & export documents", sv6_c2: "Customs clearance coordination", sv6_c3: "Duty & permit guidance", sv6_btn: "Get a quote →"
});
Object.assign(I18N.pt, {
  hero_tag: "Compras, procurement e logística",
  hero_h1_top: "Um concierge para", rotWords: ["compras", "procurement", "logística", "entregas"],
  hero_h1_bot: "entre a África do Sul e Moçambique.",
  hero_lead: "Para clientes que esperam a conveniência de cinco estrelas: encontramos, compramos, consolidamos, desembaraçamos e entregamos à sua porta em Moçambique. Um único coordenador de confiança, da primeira mensagem ao comprovativo de entrega.",
  hero_btn1: "Os nossos serviços →", hero_btn2: "Pedir cotação privada",
  platform_tag: "O seu portal SAPROLO", platform_title: "Reserve, rastreie e faça a gestão num só lugar",
  platform_book: "Solicitar envio", platform_book_sub: "Encomenda, palete ou granel · estimativa instantânea",
  platform_route_sub: "Recolhemos na África do Sul e entregamos em Moçambique",
  f1_t: "Procurement e Sourcing", f1_d: "Encontramos fornecedores, pedimos cotações e compramos por si.",
  f2_t: "Shopping Logistics", f2_d: "Fazemos compras na África do Sul, recebemos, armazenamos e entregamos em Moçambique.",
  f3_t: "Frete transfronteiriço", f3_d: "Transporte rodoviário e entregas entre a África do Sul e Moçambique.",
  f4_t: "Consolidação de carga", f4_d: "Compras de diferentes fornecedores combinadas num único envio.",
  f5_t: "Armazenagem e storage", f5_d: "Armazenamento temporário, receção, gestão de stock e expedição.",
  f6_t: "Apoio aduaneiro e de importação", f6_d: "Documentação de importação e coordenação do desembaraço aduaneiro.",
  why_h2: "O seu tempo é o recurso mais precioso.",
  why_p: "Encontrar fornecedores, comparar preços, atravessar a fronteira e tratar de documentos leva dias. Fazemos isso por si, para que se concentre no que importa.",
  why_c1: "Fornecedores verificados e preços negociados", why_c2: "Manuseamento discreto de compras de alto valor",
  why_c3: "Armazém seguro em Joanesburgo", why_c4: "Parceiros aduaneiros e entrega segura",
  s1_t: "Envie a sua lista", s1_d: "Envie a sua lista de compras ou dados do fornecedor por WhatsApp ou pelo formulário.",
  s2_t: "Encontramos e compramos", s2_d: "Verificamos fornecedores, negociamos e compramos em seu nome.",
  s3_t: "Consolidamos e enviamos", s3_d: "Combinamos as suas compras e transportamo-las além-fronteiras.",
  s4_t: "Desembaraçamos e entregamos", s4_d: "Alfândega tratada e entrega à sua porta em Moçambique.",
  pc_tag: "Serviço de cliente privado", pc_h2: "Para quem espera a conveniência de cinco estrelas",
  pc_p: "Pode não conhecer Joanesburgo, os fornecedores ou em quem confiar as suas compras. É o nosso trabalho. Compramos, verificamos, consolidamos, desembaraçamos e entregamos à sua porta em Moçambique enquanto fala com um único coordenador.",
  pc_c1: "Vamos onde prefere não ir: fornecedores e armazéns em Joanesburgo",
  pc_c2: "Manuseamento discreto de compras de alto valor", pc_c3: "Envios consolidados de várias lojas e fornecedores",
  pc_c4: "Alfândega, seguro e entrega coordenados para si", pc_btn: "Falar com um coordenador →",
  pc_card_title: "Um coordenador. Discrição total.", pc_card_text: "Da primeira mensagem de WhatsApp ao comprovativo de entrega, a mesma equipa acompanha o seu pedido.",
  pc_card1: "Compras em Sandton e Cape Town", pc_card2: "Armazenagem segura em Joanesburgo", pc_card3: "Entrega em todo o Moçambique",
  in1: "Retalho de luxo e compras pessoais", in2: "Eletrónica de alto valor", in3: "Casa e interiores", in4: "Produtos químicos (sujeitos a aprovação)",
  mb_book: "Reservar", mb_track: "Rastrear", mb_whatsapp: "WhatsApp",
  sv_h1: "Compras, procurement e logística – tratados por si",
  sv1_tag: "01 · Procurement e Sourcing", sv1_h2: "Encontramos, verificamos e compramos", sv1_p: "Diga-nos o que precisa. Encontramos fornecedores, pedimos cotações, comparamos e compramos em seu nome.",
  sv1_c1: "Pesquisa e verificação de fornecedores", sv1_c2: "Negociação de preços", sv1_c3: "Controlo de qualidade",
  sv2_tag: "02 · Shopping Logistics", sv2_h2: "Compras na África do Sul, entrega em Moçambique", sv2_p: "De boutiques em Sandton a fornecedores especializados: recebemos, armazenamos e entregamos as suas compras em Moçambique.",
  sv2_c1: "Compras pessoais e recados", sv2_c2: "Receção e armazenagem", sv2_c3: "Entrega em Moçambique",
  sv3_tag: "03 · Frete transfronteiriço", sv3_h2: "Transporte rodoviário entre África do Sul e Moçambique", sv3_p: "Cargas completas e grupagem por estrada, com a fronteira tratada pelos nossos parceiros aduaneiros.",
  sv3_c1: "Carga completa (FTL) e grupagem (LTL)", sv3_c2: "Coordenação fronteiriça", sv3_c3: "Manuseamento seguro da carga",
  sv4_tag: "04 · Consolidação de carga", sv4_h2: "Muitas compras, um só envio", sv4_p: "Combinamos encomendas de diferentes fornecedores num único envio consolidado, poupando tempo e frete.",
  sv4_c1: "Consolidação multi-fornecedor", sv4_c2: "Verificação de encomendas", sv4_c3: "Um envio, uma referência",
  sv5_tag: "05 · Armazenagem e storage", sv5_h2: "Uma base segura em Joanesburgo", sv5_p: "Armazenamento temporário, receção, gestão de stock e expedição enquanto aguarda o próximo carregamento.",
  sv5_c1: "Armazenagem curta e longa duração", sv5_c2: "Gestão de stock", sv5_c3: "Preparação de expedição",
  sv6_tag: "06 · Apoio aduaneiro e de importação", sv6_h2: "Documentação tratada por parceiros", sv6_p: "Documentação de importação e coordenação do desembaraço aduaneiro com os parceiros adequados. Mantemo-lo informado em cada etapa.",
  sv6_c1: "Documentos de importação e exportação", sv6_c2: "Coordenação do desembaraço", sv6_c3: "Orientação sobre direitos e licenças", sv6_btn: "Pedir cotação →"
});
Object.assign(I18N.af, {
  hero_tag: "Inkopies, verkryging en logistiek",
  hero_h1_top: "Een concierge vir", rotWords: ["inkopies", "verkryging", "logistiek", "aflewering"],
  hero_h1_bot: "tussen Suid-Afrika en Mosambiek.",
  hero_lead: "Vir kliënte wat vyfster-gerief verwag: ons vind, koop, konsolideer, klaar en lewer by jou deur in Mosambiek. Een betroubare koördineerder, van jou eerste boodskap tot afleweringsbewys.",
  hero_btn1: "Ons dienste →", hero_btn2: "Vra 'n privaat kwotasie",
  platform_tag: "Jou SAPROLO-portaal", platform_title: "Bespreek, volg en bestuur op een plek",
  platform_book: "Versoek 'n versending", platform_book_sub: "Pakket, palet of grootmaat · onmiddellike skatting",
  platform_route_sub: "Ons tel op in Suid-Afrika en lewer in Mosambiek",
  f1_t: "Verkryging en sourcing", f1_d: "Ons vind verskaffers, vra kwotasies en koop namens jou.",
  f2_t: "Winkel-logistiek", f2_d: "Ons koop in Suid-Afrika, ontvang, stoor en lewer in Mosambiek.",
  f3_t: "Oorgrensvrag", f3_d: "Padvrag en aflewering tussen Suid-Afrika en Mosambiek.",
  f4_t: "Vragkonsolidasie", f4_d: "Aankope van verskillende verskaffers in een versending saamgevoeg.",
  f5_t: "Pakhuis en berging", f5_d: "Tydelike berging, ontvangs, voorraadbestuur en versending.",
  f6_t: "Doeane- en invoerhulp", f6_d: "Invoerdokumentasie en doeaneklaring-koördinasie.",
  why_h2: "Jou tyd is die skaars hulpbron.",
  why_p: "Om verskaffers te vind, pryse te vergelyk, die grens oor te steek en dokumente na te jaag neem dae. Ons doen dit vir jou, sodat jy op wat saak maak kan fokus.",
  why_c1: "Gekeurde verskaffers en onderhandelde pryse", why_c2: "Diskrete hantering van hoëwaarde-aankope",
  why_c3: "Veilige pakhuis in Johannesburg", why_c4: "Doeane-vennote en versekerde aflewering",
  s1_t: "Stuur jou lys", s1_d: "Stuur jou inkopielys of verskafferbesonderhede per WhatsApp of die vorm.",
  s2_t: "Ons vind en koop", s2_d: "Ons verifieer verskaffers, onderhandel en koop namens jou.",
  s3_t: "Konsolideer en versend", s3_d: "Ons kombineer jou aankope en vervoer dit oor die grens.",
  s4_t: "Klaar en lewer", s4_d: "Doeane hanteer en afgelewer by jou deur in Mosambiek.",
  pc_tag: "Privaatkliëntdiens", pc_h2: "Vir kliënte wat vyfster-gerief verwag",
  pc_p: "Jy ken dalk nie Johannesburg, die verskaffers of wie om met jou aankope te vertrou nie. Dit is ons werk. Ons koop, verifieer, konsolideer, klaar en lewer by jou deur in Mosambiek terwyl jy met een koördineerder praat.",
  pc_c1: "Ons gaan waar jy liefs nie wil nie: verskaffers en pakhuise in Johannesburg",
  pc_c2: "Diskrete hantering van hoëwaarde-aankope", pc_c3: "Gekonsolideerde versendings van verskeie winkels en verskaffers",
  pc_c4: "Doeane, versekering en aflewering vir jou gekoördineer", pc_btn: "Praat met 'n koördineerder →",
  pc_card_title: "Een koördineerder. Volle diskresie.", pc_card_text: "Van jou eerste WhatsApp-boodskap tot afleweringsbewys, dieselfde span besit jou bestelling.",
  pc_card1: "Inkopies in Sandton en Kaapstad", pc_card2: "Veilige berging in Johannesburg", pc_card3: "Aflewering in Mosambiek",
  in1: "Luukse kleinhandel en persoonlike inkopies", in2: "Hoëwaarde-elektronika", in3: "Huis en interieur", in4: "Chemikalieë (onderhewig aan goedkeuring)",
  mb_book: "Bespreek", mb_track: "Volg", mb_whatsapp: "WhatsApp",
  sv_h1: "Inkopies, verkryging en logistiek – vir jou gedoen",
  sv1_tag: "01 · Verkryging en sourcing", sv1_h2: "Ons vind, verifieer en koop", sv1_p: "Vertel ons wat jy nodig het. Ons vind verskaffers, vra kwotasies, vergelyk en koop namens jou.",
  sv1_c1: "Verskaffersoektog en verifikasie", sv1_c2: "Prysonderhandeling", sv1_c3: "Gehaltebeheer",
  sv2_tag: "02 · Winkel-logistiek", sv2_h2: "Koop in Suid-Afrika, lewer in Mosambiek", sv2_p: "Van Sandton-boetieks tot spesialisverskaffers: ons ontvang, stoor en lewer jou aankope in Mosambiek.",
  sv2_c1: "Persoonlike inkopies en take", sv2_c2: "Ontvangs en berging", sv2_c3: "Aflewering in Mosambiek",
  sv3_tag: "03 · Oorgrensvrag", sv3_h2: "Padvrag tussen SA en Mosambiek", sv3_p: "Volle en deelvragte per pad, met die grens deur ons doeane-vennote hanteer.",
  sv3_c1: "FTL- en LTL-padvrag", sv3_c2: "Grenscoördinering", sv3_c3: "Veilige vragbantering",
  sv4_tag: "04 · Vragkonsolidasie", sv4_h2: "Baie aankope, een versending", sv4_p: "Ons kombineer bestellings van verskillende verskaffers in een gekonsolideerde versending, wat tyd en vrag bespaar.",
  sv4_c1: "Multi-verskaffer konsolidasie", sv4_c2: "Bestellingkontrole", sv4_c3: "Een versending, een verwysing",
  sv5_tag: "05 · Pakhuis en berging", sv5_h2: "'n Veilige basis in Johannesburg", sv5_p: "Tydelike berging, ontvangs, voorraadbestuur en versending terwyl jou goedere op die volgende vrag wag.",
  sv5_c1: "Kort- en langtermynberging", sv5_c2: "Voorraadbestuur", sv5_c3: "Versendingsvoorbereiding",
  sv6_tag: "06 · Doeane- en invoerhulp", sv6_h2: "Papierwerk deur vennote hanteer", sv6_p: "Invoerdokumentasie en doeaneklaring-koördinasie deur gepaste vennote. Ons hou jou op hoogte van elke stap.",
  sv6_c1: "Invoer- en uitvoerdokumente", sv6_c2: "Doeaneklaring-koördinasie", sv6_c3: "Leiding oor belasting en permitte", sv6_btn: "Kry 'n kwotasie →"
});

// Two-line service menu titles for the quote hub.
Object.assign(I18N.en, {
  f1a: "Procurement", f1b: "& Sourcing",
  f2a: "Shopping", f2b: "Logistics",
  f3a: "Cross-Border", f3b: "Freight",
  f4a: "Cargo", f4b: "Consolidation",
  f5a: "Warehousing", f5b: "& Storage",
  f6a: "Customs & Import", f6b: "Support"
});
Object.assign(I18N.pt, {
  f1a: "Procurement e", f1b: "Sourcing",
  f2a: "Shopping", f2b: "Logistics",
  f3a: "Frete", f3b: "transfronteiriço",
  f4a: "Consolidação", f4b: "de carga",
  f5a: "Armazenagem", f5b: "e storage",
  f6a: "Apoio aduaneiro", f6b: "e de importação"
});
Object.assign(I18N.af, {
  f1a: "Verkryging en", f1b: "sourcing",
  f2a: "Winkel-", f2b: "logistiek",
  f3a: "Oorgrens", f3b: "vrag",
  f4a: "Vrag", f4b: "konsolidasie",
  f5a: "Pakhuis", f5b: "en berging",
  f6a: "Doeane- en", f6b: "invoerhulp"
});

// Hero institutional video placeholder copy.
Object.assign(I18N.en, {
  hero_video_tag: "SAPROLO Institutional Video",
  hero_video_title: "See SAPROLO in action",
  hero_video_sub: "How we source, move and deliver between South Africa and Mozambique.",
  hero_video_soon: "Video coming soon"
});
Object.assign(I18N.pt, {
  hero_video_tag: "Vídeo Institucional SAPROLO",
  hero_video_title: "Veja a SAPROLO em ação",
  hero_video_sub: "Como obtemos, transportamos e entregamos entre África do Sul e Moçambique.",
  hero_video_soon: "Vídeo brevemente"
});
Object.assign(I18N.af, {
  hero_video_tag: "SAPROLO Institusionele Video",
  hero_video_title: "Sien SAPROLO in aksie",
  hero_video_sub: "Hoe ons verkry, vervoer en aflewer tussen Suid-Afrika en Mosambiek.",
  hero_video_soon: "Video kom binnekort"
});

// Premium brand voice for shared marketing copy.
Object.assign(I18N.en, {
  qt_tag: "Private freight service", qt_h1: "Plan your shipment with SAPROLO",
  qt_bc: "A coordinator reviews every request before your quote is confirmed.",
  est_mobile_label: "Estimate", est_empty: "Add your package details to see an estimate.",
  ft_desc: "Shopping, procurement, freight, consolidation, warehousing and customs support between South Africa and Mozambique. Delivered with care.",
  ab_h1: "A concierge between two economies",
  ab_who_h2: "Your shopping, procurement & logistics partner",
  ab_who_p1: "SAPROLO is a shopping, procurement and logistics company operating between South Africa and Mozambique. We help private clients and businesses source products, buy them, consolidate them, move them across the border and deliver them where they're needed.",
  ab_c1: "Reliable, transparent and discreet", ab_c2: "Local teams on both sides of the border",
  ab_m_d: "To make cross-border shopping and trade simple, reliable, discreet and affordable, from sourcing to delivery."
});
Object.assign(I18N.pt, {
  qt_tag: "Serviço de frete privado", qt_h1: "Planeie o seu envio com a SAPROLO",
  qt_bc: "Um coordenador revê cada pedido antes de confirmar a cotação.",
  est_mobile_label: "Estimativa", est_empty: "Adicione os detalhes da encomenda para ver uma estimativa.",
  ft_desc: "Compras, procurement, frete, consolidação, armazenagem e apoio aduaneiro entre a África do Sul e Moçambique. Entregue com cuidado.",
  ab_h1: "Um concierge entre duas economias",
  ab_who_h2: "O seu parceiro de compras, procurement e logística",
  ab_who_p1: "A SAPROLO é uma empresa de compras, procurement e logística que opera entre a África do Sul e Moçambique. Ajudamos clientes privados e empresas a encontrar produtos, comprá-los, consolidá-los, transportá-los além-fronteiras e entregá-los onde são necessários.",
  ab_c1: "Fiável, transparente e discreto", ab_c2: "Equipas locais em ambos os lados da fronteira",
  ab_m_d: "Tornar o comércio e as compras transfronteiriças simples, fiáveis, discretos e acessíveis, da procura à entrega."
});
Object.assign(I18N.af, {
  qt_tag: "Privaat vragdiens", qt_h1: "Beplan jou versending met SAPROLO",
  qt_bc: "’n Koördineerder hersien elke versoek voordat jou kwotasie bevestig word.",
  est_mobile_label: "Skatting", est_empty: "Voeg jou pakketbesonderhede by om ’n skatting te sien.",
  ft_desc: "Inkopies, verkryging, vrag, konsolidasie, pakhuisberging en doeanehulp tussen Suid-Afrika en Mosambiek. Met sorg afgelewer.",
  ab_h1: "’n Concierge tussen twee ekonomieë",
  ab_who_h2: "Jou vennoot vir inkopies, verkryging en logistiek",
  ab_who_p1: "SAPROLO is ’n inkopie-, verkrygings- en logistieke maatskappy wat tussen Suid-Afrika en Mosambiek werk. Ons help privaatkliënte en besighede om produkte te vind, te koop, te konsolideer, oor die grens te vervoer en te lewer waar dit nodig is.",
  ab_c1: "Betroubaar, deursigtig en diskreet", ab_c2: "Plaaslike spanne aan albei kante van die grens",
  ab_m_d: "Om oorgrens-inkopies en handel eenvoudig, betroubaar, diskreet en bekostigbaar te maak, van verkryging tot aflewering."
});

// Public quotation acceptance page.
Object.assign(I18N.en, {
  accept_tag: "Quotation", accept_h1: "Review your quotation", accept_p: "Please review the details and accept or decline online.",
  accept_reference: "Reference", accept_valid: "Valid until", accept_desc: "Description", accept_qty: "Qty", accept_unit: "Unit", accept_amount: "Amount",
  accept_total: "Total (excl. VAT)", accept_note: "VAT, import duties and customs charges are excluded unless stated. SAPROLO confirms the final charges after reviewing the shipment.",
  accept_name: "Your name", accept_message: "Message (optional)", accept_btn: "Accept quotation", accept_decline: "Decline",
  accept_accepted: "Quotation accepted", accept_declined: "Quotation declined",
  accept_thanks: "Thank you. SAPROLO will contact you to confirm the next steps.",
  accept_decline_thanks: "Your response has been recorded. SAPROLO will contact you.",
  accept_confirm_accept: "Accept this quotation?", accept_confirm_decline: "Decline this quotation?",
  accept_err: "Please try again.", accept_notfound: "Quotation not found. Check the link or contact SAPROLO."
});
Object.assign(I18N.pt, {
  accept_tag: "Cotação", accept_h1: "Reveja a sua cotação", accept_p: "Reveja os detalhes e aceite ou recuse online.",
  accept_reference: "Referência", accept_valid: "Válida até", accept_desc: "Descrição", accept_qty: "Qtd", accept_unit: "Unitário", accept_amount: "Valor",
  accept_total: "Total (sem IVA)", accept_note: "IVA, direitos de importação e encargos aduaneiros não incluídos, salvo indicação. A SAPROLO confirma os valores finais após rever o envio.",
  accept_name: "O seu nome", accept_message: "Mensagem (opcional)", accept_btn: "Aceitar cotação", accept_decline: "Recusar",
  accept_accepted: "Cotação aceite", accept_declined: "Cotação recusada",
  accept_thanks: "Obrigado. A SAPROLO entrará em contacto para confirmar os próximos passos.",
  accept_decline_thanks: "A sua resposta foi registada. A SAPROLO entrará em contacto.",
  accept_confirm_accept: "Aceitar esta cotação?", accept_confirm_decline: "Recusar esta cotação?",
  accept_err: "Tente novamente.", accept_notfound: "Cotação não encontrada. Verifique o link ou contacte a SAPROLO."
});
Object.assign(I18N.af, {
  accept_tag: "Kwotasie", accept_h1: "Hersien jou kwotasie", accept_p: "Hersien die besonderhede en aanvaar of weier aanlyn.",
  accept_reference: "Verwysing", accept_valid: "Geldig tot", accept_desc: "Beskrywing", accept_qty: "Aantal", accept_unit: "Eenheid", accept_amount: "Bedrag",
  accept_total: "Totaal (BTW uitgesluit)", accept_note: "BTW, invoerbelasting en doeanekoste uitgesluit tensy vermeld. SAPROLO bevestig die finale koste ná hersiening.",
  accept_name: "Jou naam", accept_message: "Boodskap (opsioneel)", accept_btn: "Aanvaar kwotasie", accept_decline: "Weier",
  accept_accepted: "Kwotasie aanvaar", accept_declined: "Kwotasie geweier",
  accept_thanks: "Dankie. SAPROLO sal kontak om die volgende stappe te bevestig.",
  accept_decline_thanks: "Jou antwoord is aangeteken. SAPROLO sal kontak.",
  accept_confirm_accept: "Aanvaar hierdie kwotasie?", accept_confirm_decline: "Weier hierdie kwotasie?",
  accept_err: "Probeer weer.", accept_notfound: "Kwotasie nie gevind nie. Kyk die skakel of kontak SAPROLO."
});

// Tracking polish.
Object.assign(I18N.en, { trk_help: "Need help with your shipment?", trk_help_link: "WhatsApp SAPROLO", trk_pod: "Received by" });
Object.assign(I18N.pt, { trk_help: "Precisa de ajuda com o envio?", trk_help_link: "WhatsApp SAPROLO", trk_pod: "Recebido por" });
Object.assign(I18N.af, { trk_help: "Hulp nodig met jou versending?", trk_help_link: "WhatsApp SAPROLO", trk_pod: "Ontvang deur" });

Object.assign(I18N.en, { ft_staff: "Staff login" });
Object.assign(I18N.pt, { ft_staff: "Acesso da equipa" });
Object.assign(I18N.af, { ft_staff: "Personeel-aanmelding" });

Object.assign(I18N.en, {
  sq_tag: "Request a quote",
  sq_h2: "Choose the service you need",
  sq_p: "Select any SAPROLO service below to open its tailored request form.",
  sq_card_cta: "Start request →",
  sq_modal_kicker: "SAPROLO Quote Desk",
  sq_modal_title: "Service Quote Request",
  sq_step1: "1. Service details",
  sq_step2: "2. Delivery & contact",
  sq_next: "Continue →",
  sq_back: "← Back",
  sq_submit: "Send request →",
  sq_sending: "Sending...",
  sq_done_h3: "Request received",
  sq_done_p: "Thank you. Our team has received your service request and will reply shortly.",
  sq_done_new: "Submit another request",
  sq_wa: "Chat on WhatsApp",
  sq_err_required: "Please complete the required fields before continuing.",
  sq_sourcing_item: "What do you need us to source?",
  sq_sourcing_item_ph: "Product name, brand, model, or technical specs",
  sq_sourcing_qty: "Quantity / volume",
  sq_sourcing_budget: "Estimated budget (ZAR, optional)",
  sq_sourcing_supplier: "Preferred supplier or store (optional)",
  sq_sourcing_dest: "Delivery destination in Mozambique",
  sq_shop_stores: "Stores or websites in South Africa",
  sq_shop_stores_ph: "e.g. Sandton City, Builders, Makro, Takealot...",
  sq_shop_items: "Items / shopping list or links",
  sq_shop_items_ph: "List items, sizes, colours or paste links",
  sq_shop_val: "Estimated purchase value (ZAR)",
  sq_shop_pay: "Purchasing arrangement",
  sq_shop_pay1: "I will pay the store directly (SAPROLO collects)",
  sq_shop_pay2: "SAPROLO buys on my behalf (concierge)",
  sq_cons_count: "Number of suppliers / orders",
  sq_cons_packages: "Estimated boxes / pallets",
  sq_cons_ready: "Expected ready date",
  sq_cons_notes: "Supplier names & order details",
  sq_wh_duration: "Storage duration",
  sq_wh_d1: "1 – 7 days (transit staging)",
  sq_wh_d2: "1 – 4 weeks",
  sq_wh_d3: "1+ month (ongoing stock)",
  sq_wh_space: "Space / pallets needed",
  sq_wh_cargo: "Goods to be stored",
  sq_wh_handling: "Handling requirements",
  sq_cust_dir: "Corridor direction",
  sq_cust_d1: "South Africa → Mozambique (Lebombo / Ressano Garcia)",
  sq_cust_d2: "Mozambique → South Africa",
  sq_cust_docs: "Documents / support needed",
  sq_cust_doc1: "Import / export customs clearing",
  sq_cust_doc2: "Contra Marca (MZ)",
  sq_cust_doc3: "SADC Certificate of Origin",
  sq_cust_doc4: "Permits / tariff guidance",
  sq_cust_cargo: "Cargo category & commercial invoice value"
});

Object.assign(I18N.pt, {
  sq_tag: "Pedir cotação",
  sq_h2: "Escolha o serviço que precisa",
  sq_p: "Selecione qualquer serviço SAPROLO abaixo para abrir o formulário específico.",
  sq_card_cta: "Iniciar pedido →",
  sq_modal_kicker: "Balcão de Cotações SAPROLO",
  sq_modal_title: "Pedido de Cotação",
  sq_step1: "1. Detalhes do serviço",
  sq_step2: "2. Entrega e contacto",
  sq_next: "Continuar →",
  sq_back: "← Voltar",
  sq_submit: "Enviar pedido →",
  sq_sending: "A enviar...",
  sq_done_h3: "Pedido recebido",
  sq_done_p: "Obrigado. A nossa equipa recebeu o seu pedido e responderá em breve.",
  sq_done_new: "Enviar outro pedido",
  sq_wa: "Falar no WhatsApp",
  sq_err_required: "Preencha os campos obrigatórios antes de continuar.",
  sq_sourcing_item: "O que precisa que procuremos?",
  sq_sourcing_item_ph: "Produto, marca, modelo ou especificações técnicas",
  sq_sourcing_qty: "Quantidade / volume",
  sq_sourcing_budget: "Orçamento estimado (ZAR, opcional)",
  sq_sourcing_supplier: "Fornecedor ou loja preferida (opcional)",
  sq_sourcing_dest: "Destino de entrega em Moçambique",
  sq_shop_stores: "Lojas ou sites na África do Sul",
  sq_shop_stores_ph: "ex.: Sandton City, Builders, Makro, Takealot...",
  sq_shop_items: "Lista de compras ou links",
  sq_shop_items_ph: "Liste os artigos, tamanhos, cores ou cole links",
  sq_shop_val: "Valor estimado das compras (ZAR)",
  sq_shop_pay: "Forma de compra",
  sq_shop_pay1: "Pago diretamente à loja (SAPROLO recolhe)",
  sq_shop_pay2: "SAPROLO compra em meu nome (concierge)",
  sq_cons_count: "Número de fornecedores / encomendas",
  sq_cons_packages: "Caixas / paletes estimadas",
  sq_cons_ready: "Data prevista de disponibilidade",
  sq_cons_notes: "Nomes dos fornecedores e detalhes",
  sq_wh_duration: "Duração da armazenagem",
  sq_wh_d1: "1 – 7 dias (trânsito)",
  sq_wh_d2: "1 – 4 semanas",
  sq_wh_d3: "1+ mês (stock contínuo)",
  sq_wh_space: "Espaço / paletes necessárias",
  sq_wh_cargo: "Mercadoria a armazenar",
  sq_wh_handling: "Requisitos de manuseamento",
  sq_cust_dir: "Sentido do corredor",
  sq_cust_d1: "África do Sul → Moçambique (Lebombo / Ressano Garcia)",
  sq_cust_d2: "Moçambique → África do Sul",
  sq_cust_docs: "Documentos / apoio necessário",
  sq_cust_doc1: "Desembaraço aduaneiro imp./exp.",
  sq_cust_doc2: "Contra Marca (MZ)",
  sq_cust_doc3: "Certificado de Origem SADC",
  sq_cust_doc4: "Licenças e pauta aduaneira",
  sq_cust_cargo: "Categoria da carga e valor da fatura"
});

Object.assign(I18N.af, {
  sq_tag: "Kry 'n kwotasie",
  sq_h2: "Kies die diens wat jy benodig",
  sq_p: "Kies enige SAPROLO-diens hieronder om sy pasgemaakte vorm oop te maak.",
  sq_card_cta: "Begin versoek →",
  sq_modal_kicker: "SAPROLO Kwotasietoonbank",
  sq_modal_title: "Dienskwotasieversoek",
  sq_step1: "1. Diensbesonderhede",
  sq_step2: "2. Aflewering & kontak",
  sq_next: "Gaan voort →",
  sq_back: "← Terug",
  sq_submit: "Stuur versoek →",
  sq_sending: "Stuur tans...",
  sq_done_h3: "Versoek ontvang",
  sq_done_p: "Dankie. Ons span het jou diensversoek ontvang en sal binnekort antwoord.",
  sq_done_new: "Stuur nog 'n versoek",
  sq_wa: "Gesels op WhatsApp",
  sq_err_required: "Voltooi asseblief die verpligte velde voordat jy voortgaan.",
  sq_sourcing_item: "Wat moet ons vir jou verkry?",
  sq_sourcing_item_ph: "Produknaam, handelsmerk, model of spesifikasies",
  sq_sourcing_qty: "Hoeveelheid / volume",
  sq_sourcing_budget: "Geskatte begroting (ZAR, opsioneel)",
  sq_sourcing_supplier: "Voorkeurverskaffer of winkel (opsioneel)",
  sq_sourcing_dest: "Afleweringsbestemming in Mosambiek",
  sq_shop_stores: "Winkels of webwerwe in Suid-Afrika",
  sq_shop_stores_ph: "bv. Sandton City, Builders, Makro, Takealot...",
  sq_shop_items: "Inkopielys of skakels",
  sq_shop_items_ph: "Lys items, groottes, kleure of plak skakels",
  sq_shop_val: "Geskatte aankoopwaarde (ZAR)",
  sq_shop_pay: "Aankoopreëling",
  sq_shop_pay1: "Ek betaal die winkel self (SAPROLO tel op)",
  sq_shop_pay2: "SAPROLO koop namens my (concierge)",
  sq_cons_count: "Aantal verskaffers / bestellings",
  sq_cons_packages: "Geskatte bokse / palette",
  sq_cons_ready: "Verwagte gereedheidsdatum",
  sq_cons_notes: "Verskaffersname & bestellingsbesonderhede",
  sq_wh_duration: "Bergingsduur",
  sq_wh_d1: "1 – 7 dae (deurgang)",
  sq_wh_d2: "1 – 4 weke",
  sq_wh_d3: "1+ maand (deurlopende voorraad)",
  sq_wh_space: "Spasie / palette benodig",
  sq_wh_cargo: "Goedere wat geberg moet word",
  sq_wh_handling: "Hanteringsvereistes",
  sq_cust_dir: "Korridorrigting",
  sq_cust_d1: "Suid-Afrika → Mosambiek (Lebombo / Ressano Garcia)",
  sq_cust_d2: "Mosambiek → Suid-Afrika",
  sq_cust_docs: "Dokumente / ondersteuning benodig",
  sq_cust_doc1: "Invoer- / uitvoer-doeaneklaring",
  sq_cust_doc2: "Contra Marca (MZ)",
  sq_cust_doc3: "SAOG-oorsprongsertifikaat",
  sq_cust_doc4: "Permitte & tariefleiding",
  sq_cust_cargo: "Vragkategorie & kommersiële faktuurwaarde"
});

let lang = localStorage.getItem("saprolo_lang");
if (!I18N[lang]) lang = "en";
const t = k => (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k;

const icPhone = `<svg class="ic-inl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
const icMail = `<svg class="ic-inl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;
const socialLinks = `<div class="socials">
  <a href="#" aria-label="Facebook"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg></a>
  <a href="#" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg></a>
  <a href="#" aria-label="LinkedIn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg></a>
</div>`;

document.getElementById("header").outerHTML = `
<div class="topbar"><div class="container">
  <div><span>${flagZA}<span data-i18n="country_za">South Africa</span> <b>|</b> ${flagMZ}<span data-i18n="country_mz">Mozambique</span></span><span><a href="mailto:info@saprolo.co.za">${icMail}info@saprolo.co.za</a></span></div>
  <div style="display:flex;align-items:center"><span>${icPhone}<a href="tel:+27717629659">(+27) 71 762 9659</a> / <a href="tel:+27115348554">(011) 534 8554</a></span><span data-i18n="top_hours">Mon–Sat 07:00–18:00</span>${socialLinks}</div>
</div></div>
<header class="site"><div class="container">
  <a class="brand" href="index.html"><img src="assets/logo.jpg" alt="SAPROLO Procurement & Logistics"></a>
  <nav class="main" id="nav">${links.map(([h,k])=>`<a href="${h}" class="${h.startsWith(page)?"active":""}" data-i18n="${k}">${t(k)}</a>`).join("")}<a href="quote.html" class="nav-mobile-only ${page==="quote"?"active":""}" data-i18n="nav_quote">${t("nav_quote")}</a></nav>
  <div class="head-right">
    <div class="lang-switch" role="group" aria-label="Language">
      <button type="button" data-lang="en" aria-label="English" title="English">${flagGB}</button>
      <button type="button" data-lang="pt" aria-label="Português" title="Português">${flagPT}</button>
      <button type="button" data-lang="af" aria-label="Afrikaans" title="Afrikaans">${flagZA}</button>
    </div>
    <a class="btn btn-primary" href="quote.html" data-i18n="nav_quote">Get a Quote</a>
    <button class="burger" aria-label="Menu" onclick="document.getElementById('nav').classList.toggle('open')">☰</button>
  </div>
</div></header>
<div class="mobile-bar">
  <a href="quote.html"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg><span data-i18n="mb_book">Quote</span></a>
  <a href="services.html"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg><span data-i18n="nav_services">Services</span></a>
  <a href="https://wa.me/27717629659" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><span data-i18n="mb_whatsapp">WhatsApp</span></a>
</div>`;

document.getElementById("footer").outerHTML = `
<footer><div class="container">
  <div class="cols">
    <div><img class="flogo" src="assets/logo.jpg" alt="SAPROLO"><p data-i18n="ft_desc">Sourcing, supply, logistics and delivery between South Africa and Mozambique. On time, every time.</p>${socialLinks}</div>
    <div><h4 data-i18n="ft_comp">Company</h4><ul>${footerLinks.map(([h,k])=>`<li><a href="${h}" data-i18n="${k}">${t(k)}</a></li>`).join("")}</ul></div>
    <div><h4 data-i18n="ft_serv">Services</h4><ul><li><a href="services.html#sourcing" data-i18n="f1_t">Procurement &amp; Sourcing</a></li><li><a href="services.html#shopping" data-i18n="f2_t">Shopping Logistics</a></li><li><a href="services.html#freight" data-i18n="f3_t">Cross-Border Freight</a></li><li><a href="services.html#consolidation" data-i18n="f4_t">Cargo Consolidation</a></li><li><a href="services.html#warehousing" data-i18n="f5_t">Warehousing &amp; Storage</a></li><li><a href="services.html#customs" data-i18n="f6_t">Customs &amp; Import Support</a></li></ul></div>
    <div><h4 data-i18n="ft_touch">Get in touch</h4><ul><li>${flagZA}128 11th Street, Parkmore, Sandton, JHB, 2196</li><li>${flagMZ}<span data-i18n="city_maputo">Maputo, Mozambique</span></li><li>${icPhone}<a href="tel:+27717629659">(+27) 71 762 9659</a> / <a href="tel:+27115348554">(011) 534 8554</a></li><li>${icMail}<a href="mailto:info@saprolo.co.za">info@saprolo.co.za</a></li></ul></div>
  </div>
  <div class="bottom"><span>© ${new Date().getFullYear()} SAPROLO Procurement & Logistics. <span data-i18n="ft_rights">All rights reserved.</span></span><span><a class="staff-link" href="admin/" data-i18n="ft_staff">Staff login</a> · <span data-i18n="ft_pow">Powered by</span> <b>Clapsa</b> · <span data-i18n="ft_made">Made by</span> <a href="https://salesio.github.io/portifolio/" target="_blank" rel="noopener"><b style="color:#d8ff3e">Salésio Machava</b></a></span></div>
</div></footer>`;

// Keep the phone action bar out of the first screen, then show it on scroll.
const mobileBar = document.querySelector(".mobile-bar");
if (mobileBar) {
  const updateMobileBar = () => mobileBar.classList.toggle("bar-hidden", scrollY < 240);
  addEventListener("scroll", updateMobileBar, { passive: true });
  updateMobileBar();
}

// Rotating hero word
const rot = document.getElementById("rot");
let rotIdx = 0;
if (rot) {
  setInterval(() => {
    const w = t("rotWords");
    rot.textContent = w[rotIdx = (rotIdx + 1) % w.length];
    rot.classList.remove("swap");
    void rot.offsetWidth; // restart the animation
    rot.classList.add("swap");
  }, 2600);
}

// Scroll reveal
const rev = () => document.querySelectorAll(".reveal:not(.in)").forEach(el => { if (el.getBoundingClientRect().top < innerHeight * 0.95) el.classList.add("in"); });
const io = new IntersectionObserver(es => { es.forEach(e => (e.isIntersecting || e.boundingClientRect.top < innerHeight) && e.target.classList.add("in")); rev(); }, {threshold:.05});
document.querySelectorAll(".reveal").forEach(el => io.observe(el));
addEventListener("scroll", rev, {passive:true}); rev();

// ---------------- Rate calculator ----------------
// Calibrated on real corridor benchmark:
// - Morupule Mine (Botswana) <-> Matola / Maputo Port (Mozambique): 825 km (850 km corridor ref)
// - Outbound (Coal / Bulk, 34t side-tipper, client supplies diesel): R 1,050 / ton = USD 64.00 / ton (1 load 34t = R 35,700 / USD 2,176)
// - Backhaul from Matola/Maputo (Beans / Return cargo): R 900 / ton = USD 54.86 / ton (1 load 34t = R 30,600 / USD 1,865)
const ZAR_PER_USD = 1050 / 64; // 16.40625 (exact alignment between R 1,050/t and USD 64.00/t proforma)
const CITIES = {
  "Johannesburg, SA":[-26.20,28.05],"Pretoria, SA":[-25.75,28.19],"Mbombela (Nelspruit), SA":[-25.47,30.97],
  "Komatipoort, SA":[-25.43,31.95],"Polokwane, SA":[-23.90,29.45],"Durban, SA":[-29.86,31.03],
  "Bloemfontein, SA":[-29.12,26.21],"Gqeberha, SA":[-33.96,25.60],"Cape Town, SA":[-33.92,18.42],
  "Morupule (Palapye), BW":[-22.55,27.13],"Gaborone, BW":[-24.63,25.91],
  "Maputo, MZ":[-25.97,32.57],"Matola, MZ":[-25.96,32.46],"Xai-Xai, MZ":[-25.05,33.64],
  "Inhambane, MZ":[-23.86,35.38],"Beira, MZ":[-19.84,34.84],"Chimoio, MZ":[-19.12,33.48],
  "Tete, MZ":[-16.16,33.59],"Quelimane, MZ":[-17.88,36.89],"Nampula, MZ":[-15.12,39.27],"Pemba, MZ":[-12.97,40.52]
};
function km(a,b){
  const pair = [a,b].sort().join("|");
  if (pair === "Matola, MZ|Morupule (Palapye), BW" || pair === "Maputo, MZ|Morupule (Palapye), BW") return 825;
  if (pair === "Gaborone, BW|Matola, MZ" || pair === "Gaborone, BW|Maputo, MZ") return 850;
  const R=6371,r=x=>x*Math.PI/180,[la1,lo1]=CITIES[a],[la2,lo2]=CITIES[b];
  const d=Math.sin(r(la2-la1)/2)**2+Math.cos(r(la1))*Math.cos(r(la2))*Math.sin(r(lo2-lo1)/2)**2;
  return Math.round(2*R*Math.asin(Math.sqrt(d))*1.25);
}
const zar = n => "R " + n.toLocaleString("en-ZA",{minimumFractionDigits:2,maximumFractionDigits:2});
const usd = n => "USD " + n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});

function attachBookingContinue(form, out){
  const link = out.querySelector("[data-booking-continue]");
  link?.addEventListener("click", () => {
    const data = Object.fromEntries(new FormData(form));
    ["express", "fragile", "insure", "client_diesel", "backhaul"].forEach(name => { data[name] = Boolean(form.elements[name]?.checked); });
    if (form.elements.cargo) data.cargo_label = form.elements.cargo.selectedOptions[0].textContent;
    sessionStorage.setItem("saprolo_booking_prefill", JSON.stringify(data));
  });
}

function renderCalcResult(form){
  const f = Object.fromEntries(new FormData(form));
  const out = form.querySelector(".result");
  if (f.from === f.to) { alert(t("err_same")); return; }
  const dist = km(f.from, f.to);
  const cross = f.from.slice(-2) !== f.to.slice(-2);
  const fromMZ = f.from.endsWith("MZ") && !f.to.endsWith("MZ");
  const isBackhaul = form.backhaul?.checked || fromMZ || f.cargo === "agri";

  if (f.ctype === "bulk") {
    const tons = Math.max(1, +f.tons || 34);
    const loads = Math.ceil(tons / 34);
    // Exact R 1,050/t (USD 64/t) at 825 km outbound; R 900/t at 825 km backhaul; scaled smoothly across all distances
    const baseAnchor = isBackhaul ? 900 : 1050;
    const distFactor = dist === 825 ? 1 : (0.12 + 0.88 * (dist / 825));
    const netRatePerTon = Math.round(baseAnchor * distFactor);
    const clientDiesel = form.client_diesel ? form.client_diesel.checked : true;
    const dieselPerTon = clientDiesel ? 0 : Math.round(dist * 0.42);
    const ratePerTonZar = netRatePerTon + dieselPerTon;
    const ratePerTonUsd = ratePerTonZar / ZAR_PER_USD;
    const totalZar = ratePerTonZar * tons;
    const totalUsd = ratePerTonUsd * tons;
    const days = Math.max(1, Math.ceil(dist / 500)) + (cross ? 1 : 0);

    out.innerHTML = `
      <div class="total"><div><small>${t("res_total")}</small><br><b>${zar(totalZar)}</b><div style="font-size:.85rem;color:#cfe2ff;font-weight:600">≈ ${usd(totalUsd)}</div></div>
      <div style="text-align:right"><small>${t("res_transit")}</small><br><strong>${days}–${days+1} ${t("res_days")}</strong></div></div>
      <dl>
        <dt>${t("res_dist")}</dt><dd>${dist.toLocaleString()} km</dd>
        <dt>${t("res_rate_ton")}</dt><dd>${zar(ratePerTonZar)} / t (${usd(ratePerTonUsd)} / t)</dd>
        <dt>${t("res_loads")}</dt><dd>${loads.toLocaleString()} × 34t (${tons.toLocaleString()} t)</dd>
        <dt>${t("res_route_type")}</dt><dd>${isBackhaul ? t("res_back_leg") : t("res_outbound")}</dd>
        <dt>${t("res_diesel_lbl")}</dt><dd>${clientDiesel ? t("res_diesel_net") : zar(dieselPerTon * tons)}</dd>
        <dt>${t("res_inc")}</dt><dd>${t("res_inc_val")}</dd>
      </dl>
      <p class="note">${t("res_note_bulk")}</p>
      <a class="btn" href="quote.html" data-booking-continue>${t("bk_continue_booking")}</a>`;
    attachBookingContinue(form, out);
    out.classList.add("show");
    return;
  }

  // Parcel / Pallet (kg) mode — calibrated to the same 825 km corridor curve + backhaul discount
  const qty = Math.max(1, +f.qty || 1);
  const vol = (+f.l * +f.w * +f.h) / 5000;
  const actual = +f.kg || 0;
  const charge = Math.max(actual, vol) * qty;
  // Base LTL/parcel rate anchored on corridor haulage (R 1.27/ton-km bulk floor + LTL consolidation handling)
  const backhaulMult = fromMZ ? (900 / 1050) : 1;
  let base = (160 + dist * 1.45 + charge * (2.6 + (dist / 825) * 3.8)) * backhaulMult;
  const pickupDistance = f.mode === "collect" ? km(f.collection_city || f.from, f.from) : 0;
  const pickup = f.mode === "collect" ? 250 + pickupDistance * 1.1 + charge * 0.75 : 0;
  const border = cross ? 650 : 0;
  let extras = 0;
  if (form.express?.checked) extras += base * 0.35;
  if (form.fragile?.checked) extras += base * 0.12;
  const insurance = form.insure?.checked ? Math.max(80, (+f.value || 0) * 0.015) : 0;
  const total = base + pickup + border + extras + insurance;
  const totalUsd = total / ZAR_PER_USD;
  const days = Math.max(1, Math.ceil(dist / 550)) + (cross ? 1 : 0) - (form.express?.checked ? 1 : 0);
  out.innerHTML = `
    <div class="total"><div><small>${t("res_total")}</small><br><b>${zar(total)}</b><div style="font-size:.85rem;color:#cfe2ff;font-weight:600">≈ ${usd(totalUsd)}</div></div>
    <div style="text-align:right"><small>${t("res_transit")}</small><br><strong>${Math.max(1,days)}–${Math.max(1,days)+1} ${t("res_days")}</strong></div></div>
    <dl>
      <dt>${t("res_dist")}</dt><dd>${dist.toLocaleString()} km</dd>
      <dt>${t("res_cw")}</dt><dd>${charge.toFixed(1)} kg</dd>
      <dt>${t("res_freight")}</dt><dd>${zar(base)}</dd>
      <dt>${t("res_drop")}</dt><dd>${t("res_free")}</dd>
      ${f.mode==="collect"?`<dt>${t("res_pickup_leg")} (${f.collection_city} → ${f.from}, ${pickupDistance.toLocaleString()} km)</dt><dd>${zar(pickup)}</dd>`:""}
      ${cross?`<dt>${t("res_border")}</dt><dd>${zar(border)}</dd>`:""}
      ${extras?`<dt>${t("res_extras")}</dt><dd>${zar(extras)}</dd>`:""}
      ${insurance?`<dt>${t("res_ins")}</dt><dd>${zar(insurance)}</dd>`:""}
    </dl>
    <p class="note">${t("res_note")}</p>
    <a class="btn" href="quote.html" data-booking-continue>${t("bk_continue_booking")}</a>`;
  attachBookingContinue(form, out);
  out.classList.add("show");
}

function initCalc(form){
  const origin = form.querySelector("[name=from]");
  origin.innerHTML = `<option>Johannesburg, SA</option>`;
  form.querySelector("[name=to]").innerHTML = `<option>Maputo, MZ</option>`;
  form.querySelector("[name=collection_city]").innerHTML = Object.keys(CITIES).filter(city => city.endsWith(", SA")).map(city=>`<option>${city}</option>`).join("");
  form.from.value = "Johannesburg, SA"; form.to.value = "Maputo, MZ";
  form.collection_city.value = "Johannesburg, SA";
  const serviceOptions = form.querySelectorAll(".service-option");
  const collectionFields = form.querySelector(".collection-fields");
  const collectionAddress = form.querySelector("[name=collection_address]");
  const updateService = () => {
    const collecting = form.querySelector("[name=mode]:checked")?.value === "collect";
    const parcel = form.ctype.value === "parcel";
    serviceOptions.forEach(option => option.classList.toggle("active", option.querySelector("input").checked));
    collectionFields.hidden = !(collecting && parcel);
    collectionAddress.required = collecting && parcel;
    form.querySelectorAll(".parcel-fields input[required]").forEach(input => {
      if (input !== collectionAddress) input.required = parcel;
    });
    if (form.querySelector(".result.show")) renderCalcResult(form);
  };
  form.querySelectorAll("[name=mode]").forEach(input => input.addEventListener("change", updateService));
  updateService();

  // Mode tabs: Parcel/Pallet vs Bulk/34t Truck
  const tabs = form.querySelectorAll(".calc-tabs button");
  const pFields = form.querySelector(".parcel-fields");
  const bFields = form.querySelector(".bulk-fields");
  tabs.forEach(btn => {
    btn.addEventListener("click", () => {
      tabs.forEach(b => b.classList.toggle("active", b === btn));
      const mode = btn.dataset.ctype;
      form.ctype.value = mode;
      pFields.style.display = mode === "parcel" ? "" : "none";
      bFields.style.display = mode === "bulk" ? "" : "none";
      updateService();
      if (form.querySelector(".result.show")) renderCalcResult(form);
    });
  });

  // Quick tonnage presets (34t, 68t, 60,000t)
  form.querySelectorAll(".presets button").forEach(pb => {
    pb.addEventListener("click", () => {
      form.tons.value = pb.dataset.tons;
      renderCalcResult(form);
    });
  });

  // Auto-toggle backhaul when commodity or origin changes
  form.cargo?.addEventListener("change", () => {
    if (form.cargo.value === "agri" && form.backhaul) form.backhaul.checked = true;
    else if (form.backhaul && !form.from.value.endsWith("MZ")) form.backhaul.checked = false;
  });
  form.from.addEventListener("change", () => {
    if (form.backhaul) form.backhaul.checked = form.from.value.endsWith("MZ") && !form.to.value.endsWith("MZ");
  });

  form.addEventListener("submit", e => { e.preventDefault(); renderCalcResult(form); });
}
document.querySelectorAll("form.calc").forEach(initCalc);

function initBookingWizard(form){
  if (!form) return;
  const steps = [...form.querySelectorAll(".wizard-step")];
  const indicators = [...document.querySelectorAll("[data-step-indicator]")];
  const collectionDetails = form.querySelector(".collection-details");
  const parcelDetails = form.querySelector(".parcel-details");
  const bulkDetails = form.querySelector(".bulk-details");
  const estimateCard = form.querySelector("#estimateCard");
  const review = form.querySelector("#bookingReview");
  const confirmation = form.querySelector("#bookingConfirmation");
  const pickupZone = form.elements.pickup_zone;
  const zaCities = Object.keys(CITIES).filter(city => city.endsWith(", SA"));
  pickupZone.innerHTML = `<option value="" data-i18n="bk_pickup_zone">${t("bk_pickup_zone")}</option>` +
    zaCities.map(city => `<option value="${city}">${city.replace(", SA", "")}</option>`).join("") +
    `<option value="other" data-i18n="bk_pickup_other">${t("bk_pickup_other")}</option>`;
  const today = new Date();
  form.elements.collection_date.min = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;

  let current = 1;
  const showStep = (n, scroll = true) => {
    current = n;
    steps.forEach(section => { section.hidden = Number(section.dataset.step) !== n; });
    indicators.forEach(item => {
      const step = Number(item.dataset.stepIndicator);
      item.classList.toggle("active", step === n);
      item.classList.toggle("done", step < n);
      if (step === n) item.setAttribute("aria-current", "step"); else item.removeAttribute("aria-current");
    });
    if (n === 4) renderEstimate();
    if (n === 5) renderReview();
    if (scroll) form.scrollIntoView({behavior:"smooth", block:"start"});
  };
  const updateCards = group => {
    form.querySelectorAll(`input[name="${group}"]`).forEach(input => {
      input.closest(".booking-choice")?.classList.toggle("active", input.checked);
    });
  };
  const setShipmentType = type => {
    form.elements.ctype.value = type;
    parcelDetails.hidden = type !== "parcel";
    bulkDetails.hidden = type !== "bulk";
    ["qty","l","w","h","kg","value"].forEach(name => { form.elements[name].required = type === "parcel"; });
    form.elements.goods_description.required = true;
    form.elements.tons.required = type === "bulk";
    form.elements.load_type.required = type === "bulk";
    form.elements.value_bulk.required = type === "bulk";
    updateWeight();
    if (current === 4) renderEstimate();
  };
  const setServiceOption = mode => {
    form.elements.mode.value = mode;
    collectionDetails.hidden = mode !== "collect";
    ["collection_contact","collection_phone","collection_date","pickup_address","pickup_city","pickup_zone"].forEach(name => { form.elements[name].required = mode === "collect"; });
    if (current === 4) renderEstimate();
  };
  const updateWeight = () => {
    const qty = Math.max(0, Number(form.elements.qty.value) || 0);
    const each = Math.max(0, Number(form.elements.kg.value) || 0);
    form.querySelector("#totalWeight").textContent = `${(qty * each).toLocaleString()} kg`;
  };
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const values = () => Object.fromEntries(new FormData(form));
  const getEstimate = () => {
    const f = values();
    const routeDistance = km("Johannesburg, SA", "Maputo, MZ");
    const border = 650;
    const lines = [];
    let subtotal = 0;
    if (f.ctype === "bulk") {
      const tons = Math.max(1, Number(f.tons) || 1);
      const ratePerTon = Math.round(1050 * (0.12 + 0.88 * (routeDistance / 825)));
      const freight = ratePerTon * tons;
      lines.push([t("bk_estimated_freight"), zar(freight)]);
      lines.push([t("bk_estimated_border"), t("bk_review_pending")]);
      lines.push([t("bk_warehouse_handling"), t("bk_review_pending")]);
      lines.push([t("bk_destination_delivery"), t("bk_review_pending")]);
      subtotal += freight;
      if (f.mode === "collect") lines.push([t("bk_estimated_collection"), t("bk_review_pending")]);
      if (form.elements.express.checked || form.elements.fragile.checked || form.elements.insure.checked) lines.push([t("bk_estimated_extras"), t("bk_review_pending")]);
      return {lines, subtotal, distance:routeDistance, weight:null, note:t("bk_bulk_pending_note")};
    }
    const qty = Math.max(1, Number(f.qty) || 1);
    const volumeEach = (Number(f.l || 0) * Number(f.w || 0) * Number(f.h || 0)) / 5000;
    const actualTotal = (Number(f.kg) || 0) * qty;
    const chargeable = Math.max(actualTotal, volumeEach * qty);
    const freight = 160 + routeDistance * 1.45 + chargeable * (2.6 + (routeDistance / 825) * 3.8);
    const pickupCity = f.pickup_zone;
    const pickupDistance = pickupCity && pickupCity !== "other" ? km(pickupCity, "Johannesburg, SA") : null;
    const collection = f.mode === "collect" && pickupDistance !== null ? 250 + pickupDistance * 1.1 + chargeable * .75 : 0;
    const extras = (form.elements.express.checked ? freight * .35 : 0) + (form.elements.fragile.checked ? freight * .12 : 0);
    const insurance = form.elements.insure.checked ? Math.max(80, (Number(f.value) || 0) * .015) : 0;
    lines.push([t("bk_estimated_freight"), zar(freight)]); subtotal += freight;
    lines.push([t("bk_chargeable_weight"), `${chargeable.toFixed(1)} kg`]);
    if (f.mode === "collect") {
      lines.push([t("bk_estimated_collection"), pickupDistance === null ? t("bk_review_pending") : zar(collection)]);
      subtotal += collection;
    }
    lines.push([t("bk_warehouse_handling"), t("bk_review_pending")]);
    lines.push([t("bk_estimated_border"), zar(border)]); subtotal += border;
    lines.push([t("bk_destination_delivery"), t("bk_review_pending")]);
    if (extras) { lines.push([t("bk_estimated_extras"), zar(extras)]); subtotal += extras; }
    if (insurance) { lines.push([t("bk_estimated_insurance"), zar(insurance)]); subtotal += insurance; }
    lines.push([t("bk_estimated_transit"), `${routeDistance.toLocaleString()} km`]);
    return {lines, subtotal, distance:routeDistance, weight:chargeable, note:t("bk_estimate_caveat_short")};
  };
  const renderEstimate = () => {
    const estimate = getEstimate();
    estimateCard.innerHTML = `<h3>${t("bk_review_estimate")}</h3><dl>${estimate.lines.map(([label,value]) => `<dt>${esc(label)}</dt><dd>${esc(value)}</dd>`).join("")}<dt class="estimate-total">${esc(t("bk_estimated_subtotal"))}</dt><dd class="estimate-total">${zar(estimate.subtotal)}</dd></dl><p class="note">${esc(estimate.note)}</p>`;
  };
  const reviewSection = (title, items) => `<h3>${esc(title)}</h3><dl>${items.filter(([,value]) => value).map(([label,value]) => `<dt>${esc(label)}</dt><dd>${esc(value)}</dd>`).join("")}</dl>`;
  const renderReview = () => {
    const f = values();
    const estimate = getEstimate();
    const service = f.mode === "collect" ? t("bk_collect_label") : t("calc_drop");
    const routeItems = [[t("bk_review_route"),t("bk_route_display")],[t("bk_review_service"),service],[t("bk_delivery_method"),t("bk_review_pending")]];
    const collectionItems = f.mode === "collect" ? [[t("bk_company"),f.company],[t("bk_contact_person"),f.collection_contact],[t("cf_phone"),f.collection_phone],[t("bk_collection_date"),f.collection_date],[t("bk_pickup_address"),f.pickup_address],[t("bk_suburb_city"),f.pickup_city],[t("bk_pickup_zone"),f.pickup_zone],[t("bk_access"),f.pickup_access]] : [];
    const cargoItems = f.ctype === "parcel" ? [[t("bk_goods"),f.goods_description],[t("calc_qty"),f.qty],["Dimensions",`${f.l} × ${f.w} × ${f.h} cm`],[t("bk_total_weight"),`${(Number(f.qty)*Number(f.kg)).toLocaleString()} kg`],[t("calc_val"),`R ${Number(f.value||0).toLocaleString()}`]] : [[t("bk_goods"),f.goods_description],[t("calc_tons"),`${f.tons} t`],[t("bk_load_type"),f.load_type],[t("bk_loading"),form.elements.loading_required.checked?t("bk_yes"):""],[t("bk_offloading"),form.elements.offloading_required.checked?t("bk_yes"):""],[t("bk_special_handling"),f.special_handling],[t("calc_val"),`R ${Number(f.value_bulk||0).toLocaleString()}`]];
    const extras = [form.elements.express.checked?t("calc_exp"):"",form.elements.fragile.checked?t("calc_frag"):"",form.elements.insure.checked?t("calc_ins"):""].filter(Boolean).join(", ");
    const customerItems = [[t("bk_customer_name"),f.customer_name],[t("cf_phone"),f.customer_phone],[t("cf_email"),f.customer_email]];
    review.innerHTML = reviewSection(t("bk_review_route"),routeItems) + reviewSection(t("bk_review_collection"),collectionItems) + reviewSection(t("bk_review_cargo"),cargoItems) + reviewSection(t("bk_review_extras"),[[t("bk_review_extras"),extras]]) + reviewSection(t("bk_review_estimate"),[[t("bk_estimated_subtotal"),zar(estimate.subtotal)],[t("bk_estimated_transit"),`${estimate.distance.toLocaleString()} km`],[t("bk_review_pending"),t("bk_assurance")]]) + reviewSection(t("bk_contact_details"),customerItems);
  };
  const validateStep = n => {
    const section = steps.find(item => Number(item.dataset.step) === n);
    const fields = [...section.querySelectorAll("input,select,textarea")].filter(field => field.required && !field.disabled);
    const bad = fields.find(field => !field.checkValidity());
    if (!bad) return true;
    showStep(n);
    bad.reportValidity();
    bad.focus();
    return false;
  };
  form.addEventListener("change", event => {
    const target = event.target;
    if (target.name === "shipment_type") { updateCards("shipment_type"); setShipmentType(target.value); }
    if (target.name === "service_option") { updateCards("service_option"); setServiceOption(target.value); }
    if (["qty","kg"].includes(target.name)) updateWeight();
    if (["express","fragile","insure"].includes(target.name) && current === 4) renderEstimate();
    if (current === 4 && ["l","w","h","kg","qty","value","tons","pickup_zone"].includes(target.name)) renderEstimate();
  });
  form.addEventListener("input", event => {
    if (["qty","kg"].includes(event.target.name)) updateWeight();
    if (current === 4 && ["l","w","h","kg","qty","value","tons","pickup_zone"].includes(event.target.name)) renderEstimate();
    if (current === 5 && ["customer_name","customer_phone","customer_email"].includes(event.target.name)) renderReview();
  });
  form.querySelectorAll(".wizard-next").forEach(button => button.addEventListener("click", () => {
    if (validateStep(current)) showStep(Math.min(5,current+1));
  }));
  form.querySelectorAll(".wizard-back").forEach(button => button.addEventListener("click", () => showStep(Math.max(1,current-1))));

  const prefill = () => {
    let data;
    try { data = JSON.parse(sessionStorage.getItem("saprolo_booking_prefill") || "null"); } catch { data = null; }
    if (!data) return;
    sessionStorage.removeItem("saprolo_booking_prefill");
    const type = data.ctype === "bulk" ? "bulk" : "parcel";
    form.querySelector(`[name="shipment_type"][value="${type}"]`).checked = true;
    updateCards("shipment_type"); setShipmentType(type);
    const service = data.mode === "collect" ? "collect" : "dropoff";
    form.querySelector(`[name="service_option"][value="${service}"]`).checked = true;
    updateCards("service_option"); setServiceOption(service);
    const mapping = {collection_address:"pickup_address",collection_city:"pickup_city",l:"l",w:"w",h:"h",qty:"qty",kg:"kg",value:"value",tons:"tons"};
    Object.entries(mapping).forEach(([source,name]) => { if (data[source] && form.elements[name]) form.elements[name].value = data[source]; });
    if (data.cargo_label && form.elements.goods_description) form.elements.goods_description.value = data.cargo_label;
    if (data.collection_city && [...pickupZone.options].some(option => option.value === data.collection_city)) pickupZone.value = data.collection_city;
    ["express","fragile","insure"].forEach(name => { form.elements[name].checked = Boolean(data[name]); });
    updateWeight();
  };
  setShipmentType("parcel");
  setServiceOption("dropoff");
  prefill();
  window.refreshBookingWizard = () => { if (current === 4) renderEstimate(); if (current === 5) renderReview(); };

  form.addEventListener("submit", event => {
    event.preventDefault();
    for (let n=1;n<=5;n++) if (!validateStep(n)) return;
    const f = values();
    const estimate = getEstimate();
    const date = new Date();
    const reference = `SAP-${date.getFullYear()}${String(date.getMonth()+1).padStart(2,"0")}${String(date.getDate()).padStart(2,"0")}-${Math.random().toString(36).slice(2,7).toUpperCase()}`;
    const lines = Object.entries(f).map(([key,value]) => `${key.replaceAll("_"," ")}: ${value}`).join("\n");
    const chargeLines = estimate.lines.map(([label,value]) => `${label}: ${value}`).join("\n");
    const body = `Request reference: ${reference}\nIndicative freight subtotal: ${zar(estimate.subtotal)} (subject to confirmation)\n\nEstimate breakdown\n${chargeLines}\n\nShipment request details\n${lines}`;
    const mailto = `mailto:info@saprolo.co.za?subject=${encodeURIComponent(`${t("bk_email_subject")} ${reference}`)}&body=${encodeURIComponent(body)}`;
    steps.forEach(section => { section.hidden = true; });
    confirmation.innerHTML = `<h2>${esc(t("bk_request_prepared"))}</h2><p><b>${esc(t("bk_reference"))}: ${esc(reference)}</b></p><p>${esc(t("bk_send_reminder"))}</p><p>${esc(t("bk_email_fallback"))}</p><a class="btn btn-primary" href="${mailto}">${esc(t("bk_email_link"))}</a>`;
    confirmation.hidden = false;
    window.location.href = mailto;
  });

  showStep(1, false);
}
initBookingWizard(document.querySelector("#bookingWizard"));

// Contact form & prefill
const qs = new URLSearchParams(location.search);
const msg = document.querySelector("#msg");
const contactForm = document.getElementById("contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", async e => {
    e.preventDefault();
    const button = contactForm.querySelector("button");
    if (button) { button.disabled = true; button.dataset.label = button.textContent; button.textContent = "Sending…"; }
    const data = Object.fromEntries(new FormData(contactForm));
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Could not send the message.");
      }
      contactForm.innerHTML = `<h3 data-i18n="cf_thanks_h3">${t("cf_thanks_h3")}</h3><p style="color:var(--muted)" data-i18n="cf_thanks_p">${t("cf_thanks_p")}</p>`;
    } catch (err) {
      if (button) { button.disabled = false; button.textContent = button.dataset.label || "Send Message"; }
      let note = contactForm.querySelector(".form-error");
      if (!note) { note = document.createElement("p"); note.className = "form-error"; note.style.cssText = "color:#b42318;font-size:.85rem;margin-top:.6rem"; contactForm.appendChild(note); }
      note.textContent = `${err.message} You can also email us at info@saprolo.co.za.`;
    }
  });
}

function applyLang(newLang){
  if (!I18N[newLang]) return;
  lang = newLang;
  localStorage.setItem("saprolo_lang", lang);
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const k = el.getAttribute("data-i18n");
    if (I18N[lang][k]) el.textContent = I18N[lang][k];
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const k = el.getAttribute("data-i18n-placeholder");
    if (I18N[lang][k]) el.placeholder = I18N[lang][k];
  });
  document.querySelectorAll("[data-i18n-value]").forEach(el => {
    const k = el.getAttribute("data-i18n-value");
    if (I18N[lang][k]) el.value = I18N[lang][k];
  });
  document.querySelectorAll(".lang-switch button").forEach(b => {
    b.classList.toggle("active", b.dataset.lang === lang);
  });
  if (rot) rot.textContent = t("rotWords")[rotIdx % t("rotWords").length];
  window.refreshBookingWizard?.();
  window.refreshBookingApp?.();
  window.refreshTrackingApp?.();
  window.refreshAcceptApp?.();
  document.querySelectorAll("form.calc").forEach(f => {
    if (f.querySelector(".result.show")) renderCalcResult(f);
  });
  if (msg && qs.get("route")) {
    msg.value = I18N[lang].cf_prefill(qs.get("route"), qs.get("est"));
  }
}

document.querySelectorAll(".lang-switch button").forEach(b => {
  b.addEventListener("click", () => applyLang(b.dataset.lang));
});
applyLang(lang);

// Hero institutional video placeholder: plays data-video-src when set (mp4 file or YouTube/Vimeo embed URL).
document.querySelectorAll("[data-hero-video]").forEach(frame => {
  frame.addEventListener("click", () => {
    const src = (frame.dataset.videoSrc || "").trim();
    if (src) {
      const isEmbed = /youtube\.com|youtu\.be|vimeo\.com/.test(src);
      frame.innerHTML = isEmbed
        ? `<iframe src="${src}" title="SAPROLO institutional video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
        : `<video src="${src}" controls autoplay playsinline preload="metadata"></video>`;
      frame.classList.add("playing");
      return;
    }
    const soon = frame.querySelector(".hero-video-soon");
    if (soon) {
      soon.classList.add("show");
      setTimeout(() => soon.classList.remove("show"), 2600);
    }
  });
});
