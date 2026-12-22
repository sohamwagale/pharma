"use client"

import * as React from "react"
import {
  Document,
  Image as PdfImage,
  Page,
  StyleSheet,
  Text,
  View,
  pdf,
} from "@react-pdf/renderer"
import type { Product } from "@/lib/types"

export interface CustomCatalogueOptions {
  groupByCategory: boolean
  includeCover: boolean
  includeSummaryTable: boolean
  includeImages: boolean
  includeFullSpecs: boolean
  includeApplications: boolean
  includeQuantities: boolean
  includeApprovalPage: boolean
  pageSize: "A4" | "LETTER"
  note?: string
}

export interface CatalogueItemInput {
  sku: string
  productName: string
  variantLabel?: string
  categoryName: string
  quantity: string
  unit: string
  product?: Product
}

export interface CustomCataloguePdfProps {
  title: string
  referenceCode: string
  preparedFor: string
  preparedDate: string
  brandName: string
  legalName: string
  tendersEmail: string
  hotline: string
  headquartersAddress: string
  isoCertNumber: string
  siteUrl: string
  options: CustomCatalogueOptions
  items: CatalogueItemInput[]
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 48,
    paddingBottom: 52,
    paddingHorizontal: 38,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#111827",
    backgroundColor: "#ffffff",
  },
  coverPage: {
    padding: 48,
    fontFamily: "Helvetica",
    color: "#111827",
    backgroundColor: "#ffffff",
    justifyContent: "space-between",
  },
  brandBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "#0f172a",
    paddingBottom: 14,
  },
  brandName: {
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 2,
    color: "#0f172a",
  },
  brandSub: {
    fontSize: 8,
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 2,
  },
  refBadge: {
    fontSize: 9,
    fontFamily: "Courier-Bold",
    color: "#0f172a",
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 4,
  },
  coverCenter: {
    marginVertical: "auto",
    paddingVertical: 36,
  },
  coverKicker: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    color: "#0f766e",
    marginBottom: 12,
  },
  coverTitle: {
    fontSize: 28,
    fontFamily: "Helvetica-Bold",
    lineHeight: 1.2,
    color: "#0f172a",
    marginBottom: 16,
  },
  coverMetaBox: {
    marginTop: 20,
    padding: 16,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 6,
  },
  coverMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  metaLabel: {
    fontSize: 8,
    color: "#64748b",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  metaVal: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  coverFooter: {
    borderTopWidth: 1,
    borderTopColor: "#cbd5e1",
    paddingTop: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#475569",
  },
  runningHeader: {
    position: "absolute",
    top: 22,
    left: 38,
    right: 38,
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottomWidth: 0.5,
    borderBottomColor: "#cbd5e1",
    paddingBottom: 6,
    fontSize: 7.5,
    color: "#64748b",
  },
  runningFooter: {
    position: "absolute",
    bottom: 22,
    left: 38,
    right: 38,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 0.5,
    borderTopColor: "#cbd5e1",
    paddingTop: 6,
    fontSize: 7.5,
    color: "#64748b",
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
    marginBottom: 4,
  },
  sectionSub: {
    fontSize: 8.5,
    color: "#64748b",
    marginBottom: 12,
  },
  noteBox: {
    padding: 10,
    backgroundColor: "#f0fdfa",
    borderLeftWidth: 3,
    borderLeftColor: "#0f766e",
    marginBottom: 14,
    fontSize: 8.5,
    color: "#134e4a",
  },
  table: {
    borderWidth: 0.75,
    borderColor: "#cbd5e1",
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 12,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#0f172a",
    color: "#ffffff",
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  tableRow: {
    flexDirection: "row",
    borderTopWidth: 0.5,
    borderTopColor: "#e2e8f0",
    paddingVertical: 5,
    paddingHorizontal: 6,
    fontSize: 7.5,
    alignItems: "center",
  },
  tableRowAlt: {
    backgroundColor: "#f8fafc",
  },
  catBanner: {
    backgroundColor: "#f1f5f9",
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#0f766e",
    marginTop: 10,
    marginBottom: 8,
  },
  catBannerText: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  prodCard: {
    borderWidth: 0.75,
    borderColor: "#cbd5e1",
    borderRadius: 5,
    padding: 12,
    marginBottom: 12,
    backgroundColor: "#ffffff",
  },
  prodHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 0.5,
    borderBottomColor: "#e2e8f0",
    paddingBottom: 6,
    marginBottom: 8,
  },
  prodName: {
    fontSize: 11.5,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  prodSku: {
    fontSize: 8,
    fontFamily: "Courier-Bold",
    color: "#0f766e",
    marginTop: 2,
  },
  compliancePill: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    backgroundColor: "#e2e8f0",
    color: "#1e293b",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 3,
  },
  prodBody: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 8,
  },
  prodImg: {
    width: 112,
    height: 84,
    objectFit: "cover",
    borderRadius: 3,
    borderWidth: 0.5,
    borderColor: "#cbd5e1",
  },
  prodInfo: {
    flex: 1,
  },
  prodDesc: {
    fontSize: 8,
    lineHeight: 1.4,
    color: "#334155",
    marginBottom: 6,
  },
  stripRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    backgroundColor: "#f8fafc",
    borderWidth: 0.5,
    borderColor: "#e2e8f0",
    borderRadius: 3,
    padding: 5,
  },
  stripItem: {
    width: "48%",
    fontSize: 7,
    color: "#334155",
  },
  stripLabel: {
    fontFamily: "Helvetica-Bold",
    color: "#64748b",
  },
  miniHeading: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: "#0f172a",
    marginTop: 6,
    marginBottom: 3,
  },
  specRow: {
    flexDirection: "row",
    borderTopWidth: 0.5,
    borderTopColor: "#e2e8f0",
    paddingVertical: 3,
    fontSize: 7.2,
  },
  specLabel: {
    width: "40%",
    fontFamily: "Helvetica-Bold",
    color: "#475569",
  },
  specVal: {
    width: "60%",
    fontFamily: "Courier",
    color: "#0f172a",
  },
  bulletItem: {
    fontSize: 7.3,
    color: "#334155",
    marginBottom: 2,
    paddingLeft: 8,
  },
  signGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: 28,
    rowGap: 24,
  },
  signBox: {
    width: "46%",
    borderTopWidth: 1,
    borderTopColor: "#0f172a",
    paddingTop: 6,
    fontSize: 8,
    color: "#475569",
  },
})

function resolvePdfImageSrc(raw: string | undefined, siteUrl: string) {
  if (!raw) return null
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw
  if (raw.startsWith("/")) return `${siteUrl.replace(/\/$/, "")}${raw}`
  return null
}

function RunningChrome({
  brandName,
  referenceCode,
  title,
}: {
  brandName: string
  referenceCode: string
  title: string
}) {
  return (
    <>
      <View style={styles.runningHeader} fixed>
        <Text>{brandName.toUpperCase()} · CUSTOM CATALOGUE</Text>
        <Text>{referenceCode}</Text>
      </View>
      <View style={styles.runningFooter} fixed>
        <Text>{title}</Text>
        <Text
          render={({ pageNumber, totalPages }) =>
            `Page ${pageNumber} of ${totalPages}`
          }
        />
      </View>
    </>
  )
}

export function CustomCatalogueDocument({
  title,
  referenceCode,
  preparedFor,
  preparedDate,
  brandName,
  legalName,
  tendersEmail,
  hotline,
  headquartersAddress,
  isoCertNumber,
  siteUrl,
  options,
  items,
}: CustomCataloguePdfProps) {
  const groups = React.useMemo(() => {
    if (!options.groupByCategory) {
      return [{ categoryName: "", items }]
    }
    const map = new Map<string, CatalogueItemInput[]>()
    for (const item of items) {
      const list = map.get(item.categoryName) ?? []
      list.push(item)
      map.set(item.categoryName, list)
    }
    return Array.from(map.entries()).map(([categoryName, list]) => ({
      categoryName,
      items: list,
    }))
  }, [items, options.groupByCategory])

  return (
    <Document title={title} author={brandName} subject={referenceCode}>
      {/* COVER PAGE */}
      {options.includeCover && (
        <Page size={options.pageSize} style={styles.coverPage}>
          <View style={styles.brandBar}>
            <View>
              <Text style={styles.brandName}>{brandName.toUpperCase()}</Text>
              <Text style={styles.brandSub}>
                Institutional Medical Equipment &amp; Consumables
              </Text>
            </View>
            <Text style={styles.refBadge}>{referenceCode}</Text>
          </View>

          <View style={styles.coverCenter}>
            <Text style={styles.coverKicker}>
              Custom Procurement Catalogue
            </Text>
            <Text style={styles.coverTitle}>{title}</Text>

            <View style={styles.coverMetaBox}>
              <View style={styles.coverMetaRow}>
                <Text style={styles.metaLabel}>Prepared For</Text>
                <Text style={styles.metaVal}>
                  {preparedFor || "Institutional Procurement Team"}
                </Text>
              </View>
              <View style={styles.coverMetaRow}>
                <Text style={styles.metaLabel}>Date Issued</Text>
                <Text style={styles.metaVal}>{preparedDate}</Text>
              </View>
              <View style={styles.coverMetaRow}>
                <Text style={styles.metaLabel}>Included Line Items</Text>
                <Text style={styles.metaVal}>{items.length} SKUs</Text>
              </View>
              <View style={styles.coverMetaRow}>
                <Text style={styles.metaLabel}>Quality Certification</Text>
                <Text style={styles.metaVal}>{isoCertNumber}</Text>
              </View>
            </View>

            {options.note ? (
              <View style={[styles.noteBox, { marginTop: 18 }]}>
                <Text>{options.note}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.coverFooter}>
            <View>
              <Text style={{ fontFamily: "Helvetica-Bold", color: "#0f172a" }}>
                {legalName}
              </Text>
              <Text>{headquartersAddress}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text>{tendersEmail}</Text>
              <Text>{hotline}</Text>
            </View>
          </View>
        </Page>
      )}

      {/* SUMMARY TABLE PAGE */}
      {options.includeSummaryTable && (
        <Page size={options.pageSize} style={styles.page}>
          <RunningChrome
            brandName={brandName}
            referenceCode={referenceCode}
            title={title}
          />
          <Text style={styles.sectionTitle}>Order &amp; Catalogue Summary</Text>
          <Text style={styles.sectionSub}>
            Consolidated schedule of {items.length} requested SKU(s) prepared
            for {preparedFor || "Institutional Procurement"}.
          </Text>

          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={{ width: "5%" }}>#</Text>
              <Text style={{ width: "16%" }}>SKU</Text>
              <Text style={{ width: options.includeQuantities ? "33%" : "49%" }}>
                Product / Variant
              </Text>
              <Text style={{ width: "18%" }}>Category</Text>
              <Text style={{ width: "12%" }}>Standard</Text>
              {options.includeQuantities && (
                <Text style={{ width: "16%", textAlign: "right" }}>
                  Req. Qty
                </Text>
              )}
            </View>
            {items.map((item, idx) => (
              <View
                key={`${item.sku}-${idx}`}
                style={[
                  styles.tableRow,
                  idx % 2 === 1 ? styles.tableRowAlt : {},
                ]}
                wrap={false}
              >
                <Text style={{ width: "5%", color: "#64748b" }}>{idx + 1}</Text>
                <Text
                  style={{
                    width: "16%",
                    fontFamily: "Courier-Bold",
                    color: "#0f766e",
                  }}
                >
                  {item.sku}
                </Text>
                <View
                  style={{ width: options.includeQuantities ? "33%" : "49%" }}
                >
                  <Text style={{ fontFamily: "Helvetica-Bold" }}>
                    {item.productName}
                  </Text>
                  {item.variantLabel && (
                    <Text style={{ fontSize: 6.5, color: "#64748b" }}>
                      {item.variantLabel}
                    </Text>
                  )}
                </View>
                <Text style={{ width: "18%", color: "#475569" }}>
                  {item.categoryName}
                </Text>
                <Text style={{ width: "12%", color: "#334155" }}>
                  {item.product?.complianceBadge || "ISO 13485"}
                </Text>
                {options.includeQuantities && (
                  <Text
                    style={{
                      width: "16%",
                      textAlign: "right",
                      fontFamily: "Helvetica-Bold",
                    }}
                  >
                    {item.quantity} {item.unit}
                  </Text>
                )}
              </View>
            ))}
          </View>
        </Page>
      )}

      {/* PRODUCT SPECIFICATION SHEETS */}
      <Page size={options.pageSize} style={styles.page}>
        <RunningChrome
          brandName={brandName}
          referenceCode={referenceCode}
          title={title}
        />
        <Text style={styles.sectionTitle}>Technical Specification Sheets</Text>
        <Text style={styles.sectionSub}>
          Detailed product compliance, packaging, and clinical application data.
        </Text>

        {groups.map((group) => (
          <View key={group.categoryName || "all"}>
            {group.categoryName ? (
              <View style={styles.catBanner} break={false}>
                <Text style={styles.catBannerText}>
                  {group.categoryName} ({group.items.length})
                </Text>
              </View>
            ) : null}

            {group.items.map((item, idx) => {
              const p = item.product
              const imgSrc = options.includeImages
                ? resolvePdfImageSrc(p?.images[0], siteUrl)
                : null

              return (
                <View
                  key={`${item.sku}-${idx}`}
                  style={styles.prodCard}
                  wrap={false}
                >
                  <View style={styles.prodHeader}>
                    <View>
                      <Text style={styles.prodName}>{item.productName}</Text>
                      <Text style={styles.prodSku}>
                        SKU: {item.sku} · {item.categoryName}
                      </Text>
                    </View>
                    <Text style={styles.compliancePill}>
                      {p?.complianceBadge || "ISO 13485"}
                    </Text>
                  </View>

                  <View style={styles.prodBody}>
                    {imgSrc ? (
                      <PdfImage src={imgSrc} style={styles.prodImg} />
                    ) : null}
                    <View style={styles.prodInfo}>
                      <Text style={styles.prodDesc}>
                        {options.includeFullSpecs
                          ? p?.fullDescription || p?.shortDescription || ""
                          : p?.shortDescription || ""}
                      </Text>
                      <View style={styles.stripRow}>
                        <Text style={styles.stripItem}>
                          <Text style={styles.stripLabel}>MOQ: </Text>
                          {p?.moq || "Standard"}
                        </Text>
                        <Text style={styles.stripItem}>
                          <Text style={styles.stripLabel}>Pack: </Text>
                          {p?.packSize || item.variantLabel || "Case"}
                        </Text>
                        <Text style={styles.stripItem}>
                          <Text style={styles.stripLabel}>Sterilization: </Text>
                          {p?.sterilizationMethod || "See CoA"}
                        </Text>
                        {options.includeQuantities && (
                          <Text style={styles.stripItem}>
                            <Text style={styles.stripLabel}>Req. Qty: </Text>
                            {item.quantity} {item.unit}
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>

                  {options.includeFullSpecs &&
                    p &&
                    p.specifications.length > 0 && (
                      <View>
                        <Text style={styles.miniHeading}>
                          Technical Specifications
                        </Text>
                        {p.specifications.map((s) => (
                          <View key={s.label} style={styles.specRow}>
                            <Text style={styles.specLabel}>{s.label}</Text>
                            <Text style={styles.specVal}>{s.value}</Text>
                          </View>
                        ))}
                      </View>
                    )}

                  {options.includeApplications &&
                    p &&
                    p.clinicalApplications.length > 0 && (
                      <View>
                        <Text style={styles.miniHeading}>
                          Clinical Applications
                        </Text>
                        {p.clinicalApplications.map((a) => (
                          <Text key={a} style={styles.bulletItem}>
                            • {a}
                          </Text>
                        ))}
                      </View>
                    )}
                </View>
              )
            })}
          </View>
        ))}
      </Page>

      {/* APPROVAL & QUALITY PAGE */}
      {options.includeApprovalPage && (
        <Page size={options.pageSize} style={styles.page}>
          <RunningChrome
            brandName={brandName}
            referenceCode={referenceCode}
            title={title}
          />
          <Text style={styles.sectionTitle}>
            Quality Assurance &amp; Internal Sign-Off
          </Text>
          <Text style={styles.sectionSub}>
            Prepared for hospital procurement committee review and PO approval.
          </Text>

          <View style={[styles.noteBox, { marginTop: 8 }]}>
            <Text>
              All medical devices and sterile consumables listed in this
              catalogue are supplied under {legalName} quality management
              certification ({isoCertNumber}). Certificates of Analysis (CoA)
              and lot-level traceability records accompany every institutional
              shipment.
            </Text>
          </View>

          <View style={styles.signGrid}>
            <View style={styles.signBox}>
              <Text>Requested By (Name / Signature)</Text>
            </View>
            <View style={styles.signBox}>
              <Text>Department / Cost Center</Text>
            </View>
            <View style={styles.signBox}>
              <Text>Reviewed By (CSSD / Clinical Lead)</Text>
            </View>
            <View style={styles.signBox}>
              <Text>Approved By (Procurement Director)</Text>
            </View>
            <View style={styles.signBox}>
              <Text>Official Purchase Order (PO) #</Text>
            </View>
            <View style={styles.signBox}>
              <Text>Approval Date</Text>
            </View>
          </View>

          <View style={{ marginTop: 40, fontSize: 8, color: "#64748b" }}>
            <Text style={{ fontFamily: "Helvetica-Bold", color: "#0f172a" }}>
              Institutional Procurement Desk
            </Text>
            <Text>{headquartersAddress}</Text>
            <Text>
              Email: {tendersEmail} · Hotline: {hotline}
            </Text>
          </View>
        </Page>
      )}
    </Document>
  )
}

export async function generateCustomCataloguePdfBlob(
  props: CustomCataloguePdfProps
): Promise<Blob> {
  return pdf(<CustomCatalogueDocument {...props} />).toBlob()
}
