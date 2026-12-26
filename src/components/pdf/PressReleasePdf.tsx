"use client";

import {
  Circle,
  Document,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import type { PressReleaseRecord } from "@/types/frontend";
import { formatOfficialDate } from "@/lib/format";

const styles = StyleSheet.create({
  page: {
    paddingTop: 0,
    paddingBottom: 56,
    paddingHorizontal: 0,
    backgroundColor: "#FFFFFF",
    fontFamily: "Times-Roman",
    color: "#0F172A",
  },
  topNavyBand: {
    height: 8,
    backgroundColor: "#0F172A",
    width: "100%",
  },
  topGoldBand: {
    height: 2,
    backgroundColor: "#B45309",
    width: "100%",
  },
  bodyWrap: {
    paddingTop: 32,
    paddingHorizontal: 46,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    paddingBottom: 18,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "flex-start",
    maxWidth: "70%",
  },
  sealWrap: {
    marginRight: 12,
    marginTop: 2,
  },
  institutionTitle: {
    fontFamily: "Times-Bold",
    fontSize: 15,
    color: "#0F172A",
    marginBottom: 3,
  },
  institutionSub: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
    color: "#475569",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 3,
  },
  institutionMeta: {
    fontFamily: "Helvetica",
    fontSize: 8.5,
    color: "#64748B",
  },
  headerRight: {
    alignItems: "flex-end",
  },
  refBadge: {
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#FDE68A",
    borderRadius: 3,
    paddingVertical: 3,
    paddingHorizontal: 7,
    marginBottom: 5,
  },
  refBadgeText: {
    fontFamily: "Courier-Bold",
    fontSize: 8.5,
    color: "#B45309",
  },
  dateText: {
    fontFamily: "Helvetica",
    fontSize: 8.5,
    color: "#475569",
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    marginBottom: 20,
  },
  metaLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
    color: "#64748B",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  metaTagRow: {
    flexDirection: "row",
  },
  metaTag: {
    fontFamily: "Helvetica",
    fontSize: 8,
    color: "#334155",
    backgroundColor: "#F8FAFC",
    borderWidth: 0.75,
    borderColor: "#E2E8F0",
    borderRadius: 3,
    paddingVertical: 2,
    paddingHorizontal: 6,
    marginLeft: 5,
  },
  headline: {
    fontFamily: "Times-Bold",
    fontSize: 19,
    lineHeight: 1.28,
    color: "#0F172A",
    marginBottom: 14,
  },
  dateline: {
    fontFamily: "Times-Bold",
    fontSize: 10.5,
    color: "#334155",
    marginBottom: 10,
  },
  paragraph: {
    fontFamily: "Times-Roman",
    fontSize: 11,
    lineHeight: 1.65,
    color: "#1E293B",
    marginBottom: 10,
    textAlign: "justify",
  },
  signatorySection: {
    marginTop: 34,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  enquiriesBox: {
    fontFamily: "Helvetica",
    fontSize: 8,
    lineHeight: 1.45,
    color: "#64748B",
  },
  enquiriesTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    color: "#334155",
    marginBottom: 2,
  },
  signatoryRight: {
    alignItems: "flex-end",
  },
  signatureRule: {
    width: 140,
    height: 1,
    backgroundColor: "#CBD5E1",
    marginBottom: 6,
  },
  signatoryName: {
    fontFamily: "Times-Bold",
    fontSize: 10.5,
    color: "#0F172A",
    marginBottom: 2,
  },
  signatoryRole: {
    fontFamily: "Helvetica",
    fontSize: 8,
    color: "#64748B",
  },
  signatoryRef: {
    fontFamily: "Courier",
    fontSize: 7.5,
    color: "#B45309",
    marginTop: 4,
  },
  footer: {
    position: "absolute",
    bottom: 22,
    left: 46,
    right: 46,
    borderTopWidth: 0.75,
    borderTopColor: "#E2E8F0",
    paddingTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    fontFamily: "Helvetica",
    fontSize: 7.5,
    color: "#64748B",
  },
});

export function PressReleasePdf({ release }: { release: PressReleaseRecord }) {
  const formattedDate = formatOfficialDate(release.release_date);
  const paragraphs = release.content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <Document
      title={`${release.reference_number} - ${release.title}`}
      author="Office of the Public Relations Officer"
      subject={release.category.category_name}
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.topNavyBand} />
        <View style={styles.topGoldBand} />

        <View style={styles.bodyWrap}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.sealWrap}>
                <Svg width="40" height="40" viewBox="0 0 48 48">
                  <Circle
                    cx="24"
                    cy="24"
                    r="21"
                    fill="#FEF3C7"
                    stroke="#B45309"
                    strokeWidth="1.5"
                  />
                  <Circle
                    cx="24"
                    cy="24"
                    r="17"
                    stroke="#0F172A"
                    strokeWidth="1"
                  />
                  <Path
                    d="M24 11L33 15V23.5C33 29.2 29.1 34.3 24 36C18.9 34.3 15 29.2 15 23.5V15L24 11Z"
                    stroke="#0F172A"
                    strokeWidth="1.6"
                  />
                  <Path
                    d="M19.5 24.2H28.5M24 19V29.5"
                    stroke="#B45309"
                    strokeWidth="1.5"
                  />
                </Svg>
              </View>
              <View>
                <Text style={styles.institutionTitle}>
                  Office of the Public Relations Officer
                </Text>
                <Text style={styles.institutionSub}>
                  Public Relations &amp; Media Cell · University Directorate
                </Text>
                <Text style={styles.institutionMeta}>
                  {release.department.department_name} ·{" "}
                  {release.district.district_name} Campus
                </Text>
              </View>
            </View>

            <View style={styles.headerRight}>
              <View style={styles.refBadge}>
                <Text style={styles.refBadgeText}>
                  {release.reference_number}
                </Text>
              </View>
              <Text style={styles.dateText}>{formattedDate}</Text>
            </View>
          </View>

          {/* Classification Row */}
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>
              Official Press Note · For Immediate Release
            </Text>
            <View style={styles.metaTagRow}>
              <Text style={styles.metaTag}>
                {release.category.category_name}
              </Text>
              <Text style={styles.metaTag}>{release.language}</Text>
            </View>
          </View>

          {/* Headline */}
          <Text style={styles.headline}>{release.title}</Text>

          {/* Dateline */}
          <Text style={styles.dateline}>
            {release.district.district_name.toUpperCase()}, {formattedDate} —
          </Text>

          {/* Content Paragraphs */}
          {paragraphs.map((paragraph, index) => (
            <Text key={index} style={styles.paragraph}>
              {paragraph}
            </Text>
          ))}

          {/* Signatory Footer Block */}
          <View style={styles.signatorySection} wrap={false}>
            <View style={styles.enquiriesBox}>
              <Text style={styles.enquiriesTitle}>Media Enquiries</Text>
              <Text>Public Relations &amp; Media Cell</Text>
              <Text>{release.district.district_name} Campus</Text>
            </View>
            <View style={styles.signatoryRight}>
              <View style={styles.signatureRule} />
              <Text style={styles.signatoryName}>Public Relations Officer</Text>
              <Text style={styles.signatoryRole}>
                {release.department.department_name}
              </Text>
              <Text style={styles.signatoryRef}>
                Ref: {release.reference_number}
              </Text>
            </View>
          </View>
        </View>

        {/* Fixed Running Footer */}
        <View style={styles.footer} fixed>
          <Text>
            University Public Relations Office · Official Media Release
          </Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `${release.reference_number}  |  Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}
