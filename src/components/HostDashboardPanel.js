import ListingCalendarManager from "./ListingCalendarManager";
import React, { useEffect, useRef, useState } from "react";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Dialog as MuiDialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  LinearProgress,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";

import AddHomeWorkRoundedIcon from "@mui/icons-material/AddHomeWorkRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import CancelRoundedIcon from "@mui/icons-material/CancelRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import HourglassTopRoundedIcon from "@mui/icons-material/HourglassTopRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import MailRoundedIcon from "@mui/icons-material/MailRounded";
import PauseCircleRoundedIcon from "@mui/icons-material/PauseCircleRounded";
import PendingActionsRoundedIcon from "@mui/icons-material/PendingActionsRounded";
import PlayCircleRoundedIcon from "@mui/icons-material/PlayCircleRounded";
import QueryStatsRoundedIcon from "@mui/icons-material/QueryStatsRounded";
import BarChartRoundedIcon from "@mui/icons-material/BarChartRounded";
import PaidRoundedIcon from "@mui/icons-material/PaidRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import TaskAltRoundedIcon from "@mui/icons-material/TaskAltRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";

import { useOptionalStoretApp } from "../context/StoretAppContext";
import AlertDialog from "./ui/AlertDialog";
import { useRef as usePayoutRef } from "react";
import ListingEditActions from "./ListingEditActions";
import { payoutService } from "../services/payoutService";
import { APP_ROUTES, buildListingPath } from "../routes/appRoutes";
import {
  AVAILABILITY_STATUSES,
  LISTING_STATUSES,
} from "../constants/appEnums";
import { BOOKING_STATUSES } from "../utils/bookingUtils";
import { getHostPayoutStatus } from "../utils/payoutUtils";
import { getDefaultStatusBreakdown, getHostAnalyticsSummaryValue } from "../utils/hostAnalyticsUtils";
import {
  getBookingRequestPrimaryAction,
  getBookingTimestamp,
  sortBookingRequestsByNewest,
} from "../utils/bookingSelectors";

const APPROVED_OR_BETTER_STATUSES = [
  BOOKING_STATUSES.APPROVED,
  BOOKING_STATUSES.CONFIRMED,
  BOOKING_STATUSES.ACTIVE,
  BOOKING_STATUSES.COMPLETED,
];

const BOOKED_STATUSES = [
  BOOKING_STATUSES.CONFIRMED,
  BOOKING_STATUSES.ACTIVE,
  BOOKING_STATUSES.COMPLETED,
];

const LISTING_BLOCKING_BOOKING_STATUSES = [
  BOOKING_STATUSES.APPROVED,
  BOOKING_STATUSES.CONFIRMED,
  BOOKING_STATUSES.ACTIVE,
];


const DASHBOARD_SECTIONS = {
  attention: "needs-attention",
  requests: "reservation-requests",
  active: "active-rentals",
  listings: "hosted-listings",
  messages: "messages",
  analytics: "analytics",
};

const BOOKING_TABS = [
  {
    key: "pending",
    label: "Pending",
    statuses: [BOOKING_STATUSES.PENDING],
    emptyTitle: "No pending requests",
    emptyDescription: "New renter requests will appear here first.",
  },
  {
    key: "waitlisted",
    label: "Waitlisted",
    statuses: [BOOKING_STATUSES.WAITLISTED],
    emptyTitle: "No waitlisted renters",
    emptyDescription: "Requests you move to the waitlist will appear here.",
  },
  {
    key: "approved",
    label: "Approved",
    statuses: [BOOKING_STATUSES.APPROVED],
    emptyTitle: "No approved requests awaiting checkout",
    emptyDescription: "Approved renters will appear here until they complete checkout.",
  },
  {
    key: "active",
    label: "Confirmed / Active",
    statuses: [BOOKING_STATUSES.CONFIRMED, BOOKING_STATUSES.ACTIVE],
    emptyTitle: "No confirmed or active rentals",
    emptyDescription: "Paid and active rentals will appear here.",
  },
  {
    key: "completed",
    label: "Completed",
    statuses: [BOOKING_STATUSES.COMPLETED],
    emptyTitle: "No completed rentals yet",
    emptyDescription: "Completed rentals will be stored here for review and history.",
  },
  {
    key: "closed",
    label: "Closed",
    statuses: [BOOKING_STATUSES.CANCELLED, BOOKING_STATUSES.DECLINED],
    emptyTitle: "No closed requests",
    emptyDescription: "Cancelled or declined requests will appear here.",
  },
];

const DEFAULT_VISIBLE_ITEMS = 4;

function formatDateTime(dateValue) {
  if (!dateValue) {
    return "Recently";
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Recently";
  }

  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getPriceValue(price) {
  const numeric = Number(String(price).replace(/[^0-9.]/g, ""));
  return Number.isNaN(numeric) ? 0 : numeric;
}

function formatMoney(value) {
  return `$${Number(value || 0).toFixed(0)}`;
}

function formatMoneyExact(value) {
  return Number(value || 0).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

function formatPercent(value) {
  return `${Number(value || 0).toFixed(0)}%`;
}

function getStatusChipProps(status = "") {
  const statusMap = {
    [BOOKING_STATUSES.PENDING]: {
      color: "warning",
      icon: <PendingActionsRoundedIcon />,
    },
    [BOOKING_STATUSES.APPROVED]: {
      color: "success",
      icon: <CheckCircleRoundedIcon />,
    },
    [BOOKING_STATUSES.WAITLISTED]: {
      color: "info",
      icon: <HourglassTopRoundedIcon />,
    },
    [BOOKING_STATUSES.DECLINED]: {
      color: "error",
      icon: <CancelRoundedIcon />,
    },
    [BOOKING_STATUSES.CONFIRMED]: {
      color: "success",
      icon: <TaskAltRoundedIcon />,
    },
    [BOOKING_STATUSES.ACTIVE]: {
      color: "primary",
      icon: <PlayCircleRoundedIcon />,
    },
    [BOOKING_STATUSES.COMPLETED]: {
      color: "default",
      icon: <TaskAltRoundedIcon />,
    },
    [BOOKING_STATUSES.CANCELLED]: {
      color: "default",
      icon: <CancelRoundedIcon />,
    },
  };

  return statusMap[status] || { color: "default", icon: null };
}

function getListingRating(listing = {}) {
  return Number(listing.averageRating || listing.rating || 0);
}

function getListingReviewCount(listing = {}) {
  return Number(listing.reviewCount || listing.reviews || 0);
}

function StatCard({ icon, label, value, helper, tone = "primary", onClick }) {
  const clickableProps = onClick
    ? {
        role: "button",
        tabIndex: 0,
        onClick,
        onKeyDown: (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onClick();
          }
        },
      }
    : {};

  return (
    <Card
      elevation={0}
      {...clickableProps}
      sx={{
        height: "100%",
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 4,
        bgcolor: "background.paper",
        cursor: onClick ? "pointer" : "default",
        transition: "transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
        "&:hover": onClick
          ? {
              transform: "translateY(-2px)",
              borderColor: `${tone}.main`,
              boxShadow: 4,
            }
          : undefined,
        "&:focus-visible": onClick
          ? {
              outline: "3px solid",
              outlineColor: `${tone}.light`,
              outlineOffset: 2,
            }
          : undefined,
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1.5} alignItems="flex-start">
          <Box
            sx={(theme) => ({
              width: 42,
              height: 42,
              borderRadius: 3,
              display: "grid",
              placeItems: "center",
              color: `${tone}.main`,
              bgcolor: alpha(theme.palette[tone]?.main || theme.palette.primary.main, 0.1),
              flexShrink: 0,
            })}
          >
            {icon}
          </Box>

          <Box>
            <Typography variant="h4" sx={{ lineHeight: 1, fontWeight: 900 }}>
              {value}
            </Typography>
            <Typography sx={{ mt: 0.5, fontWeight: 800 }}>{label}</Typography>
            {helper && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {helper}
              </Typography>
            )}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

function PayoutStatusBanner({
  payoutStatus,
  draftCount = 0,
  onSetupPayouts,
  onRefreshPayoutStatus,
  isStarting = false,
  isRefreshing = false,
  actionError = "",
}) {
  const isReady = payoutStatus?.isReady;
  const severity = payoutStatus?.severity || "warning";
  const hasConnectAccount = Boolean(payoutStatus?.hasStripeConnectAccount);

  return (
    <Alert
      severity={severity}
      icon={<PaidRoundedIcon />}
      sx={{
        mb: 3,
        borderRadius: 4,
        alignItems: "flex-start",
        '& .MuiAlert-icon': { mt: 0.35 },
      }}
      action={
        isReady ? null : (
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1}
            sx={{ minWidth: { sm: 270 } }}
          >
            <Button
              color="inherit"
              size="small"
              variant="contained"
              onClick={onSetupPayouts}
              disabled={isStarting || isRefreshing}
              startIcon={isStarting ? <CircularProgress size={16} color="inherit" /> : null}
              sx={{ whiteSpace: "nowrap", fontWeight: 900 }}
            >
              {hasConnectAccount ? "Continue verification" : "Verify identity & set up payouts"}
            </Button>
            {hasConnectAccount && (
              <Button
                color="inherit"
                size="small"
                variant="outlined"
                onClick={onRefreshPayoutStatus}
                disabled={isStarting || isRefreshing}
                startIcon={isRefreshing ? <CircularProgress size={16} color="inherit" /> : null}
                sx={{ whiteSpace: "nowrap", fontWeight: 900 }}
              >
                Check status
              </Button>
            )}
          </Stack>
        )
      }
    >
      <Typography fontWeight={950}>
        {payoutStatus?.title || "Verify identity and payouts before going live"}
      </Typography>
      <Typography variant="body2" sx={{ mt: 0.25 }}>
        {isReady
          ? "Your payout account is ready, so active listings can be booked and paid through Storet."
          : "New listings are saved as drafts and hidden from renters until Stripe verifies your identity and payout method."}
        {!isReady && draftCount > 0
          ? ` You currently have ${draftCount} draft ${draftCount === 1 ? "listing" : "listings"} waiting for payout setup.`
          : ""}
      </Typography>
      {!isReady && (
        <Typography variant="body2" sx={{ mt: 0.75, fontWeight: 800 }}>
          Stripe may ask for individual/business type, identity details, and payout information. Most Storet hosts should choose Individual unless they list through a registered business. Storet does not see or store your SSN or bank account details.
        </Typography>
      )}
      {actionError && (
        <Typography color="error" variant="body2" sx={{ mt: 0.75, fontWeight: 800 }}>
          {actionError}
        </Typography>
      )}
    </Alert>
  );
}

function EmptyState({ icon, title, description, action }) {
  return (
    <Card
      elevation={0}
      sx={{
        border: "1px dashed",
        borderColor: "divider",
        borderRadius: 4,
        bgcolor: "background.default",
      }}
    >
      <CardContent sx={{ p: { xs: 3, md: 4 }, textAlign: "center" }}>
        <Box
          sx={{
            width: 58,
            height: 58,
            borderRadius: "50%",
            bgcolor: "background.paper",
            display: "grid",
            placeItems: "center",
            mx: "auto",
            mb: 1.5,
            color: "primary.main",
            border: "1px solid",
            borderColor: "divider",
          }}
        >
          {icon}
        </Box>

        <Typography variant="h5">{title}</Typography>
        <Typography color="text.secondary" sx={{ mt: 0.75, mb: action ? 2 : 0 }}>
          {description}
        </Typography>
        {action}
      </CardContent>
    </Card>
  );
}

function MetricPill({ label, value }) {
  return (
    <Box
      sx={{
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 3,
        px: 1.5,
        py: 1.15,
        bgcolor: "background.default",
      }}
    >
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800 }}>
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 900 }}>{value}</Typography>
    </Box>
  );
}


function DashboardSection({
  id,
  title,
  eyebrow,
  description,
  expanded,
  onToggle,
  onEntered,
  summary,
  summaryClassName = "",
  children,
}) {
  return (
    <Accordion
      className="storet-dashboard-section"
      id={id}
      disableGutters
      elevation={0}
      expanded={expanded}
      onChange={onToggle}
      slotProps={{ transition: { onEntered } }}
      sx={{
        scrollMarginTop: { xs: 96, md: 112 },
        border: "1px solid",
        borderColor: "divider",
        borderRadius: "24px !important",
        overflow: "hidden",
        mb: 2,
        bgcolor: "background.paper",
        "&:before": { display: "none" },
      }}
    >
      <AccordionSummary
        expandIcon={<ExpandMoreRoundedIcon />}
        sx={{
          px: { xs: 2.5, md: 3.5 },
          py: 1.5,
          alignItems: "center",
          "& .MuiAccordionSummary-content": {
            my: 0,
          },
        }}
      >
        <Stack
          direction="row"
          spacing={2}
          alignItems="center"
          justifyContent="space-between"
          className="storet-dashboard-section-heading"
          sx={{ width: "100%", pr: 2, minWidth: 0, alignItems: "center", justifyContent: "space-between", "& > :first-of-type": { minWidth: 0, flex: 1 } }}
        >
          <Box>
            {eyebrow && (
              <Typography
                variant="overline"
                color="primary"
                sx={{ fontWeight: 900, letterSpacing: 1.2 }}
              >
                {eyebrow}
              </Typography>
            )}
            <Typography variant="h5" sx={{ fontWeight: 900 }}>
              {title}
            </Typography>
            {description && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {description}
              </Typography>
            )}
          </Box>

          <Box className={`storet-section-summary${summaryClassName ? ` ${summaryClassName}` : ""}`} sx={{ ml: "auto", flexShrink: 0, maxWidth: { xs: 130, sm: 240 }, display: "flex", alignSelf: "center", alignItems: "center", justifyContent: "flex-end", textAlign: "right",
            "& > .MuiStack-root": { alignItems: "flex-end", justifyContent: "flex-end", flexWrap: "wrap" },
            "& .MuiChip-root": { maxWidth: "100%", height: "auto", minHeight: 24 },
            "& .MuiChip-label": { whiteSpace: "normal", py: 0.5, overflowWrap: "anywhere" } }}>
            {summary}
          </Box>
        </Stack>
      </AccordionSummary>

      <AccordionDetails sx={{ px: { xs: 2.5, md: 3.5 }, pb: { xs: 2.5, md: 3.5 }, pt: 0 }}>
        {children}
      </AccordionDetails>
    </Accordion>
  );
}

function SectionNavChip({ label, count, onClick, active = false }) {
  return (
    <Chip
      label={count !== undefined ? `${label} · ${count}` : label}
      onClick={onClick}
      variant={active ? "filled" : "outlined"}
      color="primary"
      sx={{
        width: { md: "100%" },
        justifyContent: { md: "flex-start" },
        fontWeight: 900,
        borderRadius: 999,
        px: 0.5,
        bgcolor: active ? "primary.main" : "background.paper",
        color: active ? "primary.contrastText" : "primary.main",
        "& .MuiChip-label": {
          width: { md: "100%" },
          textAlign: { md: "left" },
        },
      }}
    />
  );
}

function DashboardSectionNav({ activeSection, onOpenSection, counts }) {
  const navItems = [
    { id: DASHBOARD_SECTIONS.attention, label: "Needs attention", count: counts.actionNeededCount },
    { id: DASHBOARD_SECTIONS.requests, label: "Requests", count: counts.requestCount },
    { id: DASHBOARD_SECTIONS.active, label: "Active rentals", count: counts.activeRentalCount },
    { id: DASHBOARD_SECTIONS.listings, label: "Listings", count: counts.listingCount },
    { id: DASHBOARD_SECTIONS.messages, label: "Messages", count: counts.messageCount },
    { id: DASHBOARD_SECTIONS.analytics, label: "Analytics" },
  ];

  return (
    <Card
      elevation={0}
      sx={{
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 4,
        bgcolor: "background.paper",
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <FormControl className="storet-mobile-section-select" fullWidth sx={{ display: { xs: "flex", sm: "none" } }}>
          <InputLabel id="storet-dashboard-jump-label" shrink>Dashboard sections</InputLabel>
          <Select labelId="storet-dashboard-jump-label" label="Dashboard sections" displayEmpty
            value={navItems.some(item => item.id === activeSection) ? activeSection : ""}
            onChange={event => onOpenSection(event.target.value)}
            renderValue={value => navItems.find(item => item.id === value)?.label || "Jump to a section"}>
            {navItems.map(item => <MenuItem key={item.id} value={item.id}>
              {item.label}{item.count !== undefined ? ` · ${item.count}` : ""}
            </MenuItem>)}
          </Select>
        </FormControl>
        <Typography className="storet-desktop-section-label" variant="caption" color="text.secondary" sx={{ display: "block", px: 1.5, fontWeight: 900 }}>
          Dashboard sections
        </Typography>

        <Stack
          className="storet-desktop-section-links"
          direction={{ xs: "row", md: "column" }}
          spacing={1}
          useFlexGap
          flexWrap="wrap"
          sx={{ mt: 1.25, flexWrap: "wrap" }}
        >
          {navItems.map((item) => (
            <SectionNavChip
              key={item.id}
              label={item.label}
              count={item.count}
              active={activeSection === item.id}
              onClick={() => onOpenSection(item.id)}
            />
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}

function ShowMoreButton({ visibleCount, totalCount, expanded, onClick, itemLabel = "items" }) {
  if (totalCount <= visibleCount) {
    return null;
  }

  return (
    <Button variant="text" onClick={onClick} sx={{ alignSelf: "flex-start", fontWeight: 900 }}>
      {expanded ? `Show fewer ${itemLabel}` : `Show all ${totalCount} ${itemLabel}`}
    </Button>
  );
}

function DetailRow({ label, value }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800 }}>
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 800 }}>{value || "Not provided"}</Typography>
    </Box>
  );
}

function BookingActionButtons({ request, onUpdateBookingRequestStatus, onUpdateBookingLifecycle }) {
  const primaryAction = getBookingRequestPrimaryAction(request);

  return (
    <Stack className="storet-host-wrap-row storet-booking-actions" direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2 }}>
      {request.status === BOOKING_STATUSES.PENDING && (
        <>
          <Button
            variant="contained"
            size="small"
            startIcon={<CheckCircleRoundedIcon />}
            onClick={() => onUpdateBookingRequestStatus(request.id, BOOKING_STATUSES.APPROVED)}
          >
            Approve
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={<HourglassTopRoundedIcon />}
            onClick={() => onUpdateBookingRequestStatus(request.id, BOOKING_STATUSES.WAITLISTED)}
          >
            Waitlist
          </Button>

          <Button
            variant="outlined"
            size="small"
            color="error"
            startIcon={<CancelRoundedIcon />}
            onClick={() => onUpdateBookingRequestStatus(request.id, BOOKING_STATUSES.DECLINED)}
          >
            Decline
          </Button>
        </>
      )}

      {request.status === BOOKING_STATUSES.WAITLISTED && (
        <>
          <Button
            variant="contained"
            size="small"
            startIcon={<CheckCircleRoundedIcon />}
            onClick={() => onUpdateBookingRequestStatus(request.id, BOOKING_STATUSES.APPROVED)}
          >
            Approve
          </Button>

          <Button
            variant="outlined"
            size="small"
            onClick={() => onUpdateBookingRequestStatus(request.id, BOOKING_STATUSES.PENDING)}
          >
            Move to pending
          </Button>

          <Button
            variant="outlined"
            size="small"
            color="error"
            startIcon={<CancelRoundedIcon />}
            onClick={() => onUpdateBookingLifecycle(request.id, BOOKING_STATUSES.CANCELLED)}
          >
            Cancel
          </Button>
        </>
      )}

      {request.status === BOOKING_STATUSES.APPROVED && (
        <>
          <Button
            variant="outlined"
            size="small"
            onClick={() => onUpdateBookingRequestStatus(request.id, BOOKING_STATUSES.PENDING)}
          >
            Move to pending
          </Button>

          <Button
            variant="outlined"
            size="small"
            onClick={() => onUpdateBookingRequestStatus(request.id, BOOKING_STATUSES.WAITLISTED)}
          >
            Move to waitlist
          </Button>

          <Button
            variant="outlined"
            size="small"
            color="error"
            startIcon={<CancelRoundedIcon />}
            onClick={() => onUpdateBookingLifecycle(request.id, BOOKING_STATUSES.CANCELLED)}
          >
            Cancel
          </Button>
        </>
      )}

      {request.status === BOOKING_STATUSES.CONFIRMED && (
        <>
          <Button
            variant="contained"
            size="small"
            startIcon={<PlayCircleRoundedIcon />}
            onClick={() => onUpdateBookingLifecycle(request.id, BOOKING_STATUSES.ACTIVE)}
          >
            Mark active
          </Button>

          <Button
            variant="outlined"
            size="small"
            color="error"
            startIcon={<CancelRoundedIcon />}
            onClick={() => onUpdateBookingLifecycle(request.id, BOOKING_STATUSES.CANCELLED)}
          >
            Cancel
          </Button>
        </>
      )}

      {request.status === BOOKING_STATUSES.ACTIVE && (
        <Button
          variant="contained"
          size="small"
          startIcon={<TaskAltRoundedIcon />}
          onClick={() => onUpdateBookingLifecycle(request.id, BOOKING_STATUSES.COMPLETED)}
        >
          Mark completed
        </Button>
      )}

      <Button
        component={RouterLink}
        to={primaryAction.to}
        variant="text"
        size="small"
        endIcon={<ArrowForwardRoundedIcon />}
      >
        {primaryAction.label}
      </Button>
    </Stack>
  );
}

function BookingRequestCard({ request, onUpdateBookingRequestStatus, onUpdateBookingLifecycle }) {
  const chipProps = getStatusChipProps(request.status);

  return (
    <Card
      elevation={0}
      sx={{
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 4,
        overflow: "hidden",
      }}
    >
      <CardContent sx={{ p: { xs: 2.25, md: 3 } }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          alignItems={{ xs: "flex-start", sm: "center" }}
          justifyContent="space-between"
          sx={{ mb: 1.5 }}
        >
          <Stack className="storet-host-wrap-row" direction="row" spacing={1} useFlexGap flexWrap="wrap">
            <Chip
              icon={chipProps.icon}
              label={request.status}
              color={chipProps.color}
              size="small"
              sx={{ fontWeight: 800 }}
            />
            <Chip
              icon={<ScheduleRoundedIcon />}
              label={formatDateTime(getBookingTimestamp(request))}
              variant="outlined"
              size="small"
              sx={{ fontWeight: 700 }}
            />
          </Stack>

          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 800 }}>
            {request.rateDisplay || formatMoney(request.listingPrice)}
          </Typography>
        </Stack>

        <Typography variant="h5" sx={{ mb: 0.5 }}>
          {request.listingTitle}
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Request from {request.renterName || "Renter"}
        </Typography>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
            gap: 1.5,
            mb: request.notes || request.waitlistReason ? 2 : 0,
          }}
        >
          <DetailRow label="Renter email" value={request.renterEmail} />
          <DetailRow label="Move-in" value={request.moveInDate} />
          <DetailRow label="Move-out" value={request.moveOutDate} />
          <DetailRow label="Duration" value={request.duration} />
          {request.storageTotal != null && <DetailRow label="Storage total" value={formatMoney(request.storageTotal)} />}
        </Box>

        {(request.waitlistReason || request.notes) && (
          <Stack spacing={1.25} sx={{ mb: 0.5 }}>
            {request.waitlistReason && (
              <Alert severity="info" variant="outlined" sx={{ borderRadius: 3 }}>
                <strong>Waitlist reason:</strong> {request.waitlistReason}
              </Alert>
            )}

            {request.notes && (
              <Alert severity="info" variant="outlined" sx={{ borderRadius: 3 }}>
                <strong>Renter notes:</strong> {request.notes}
              </Alert>
            )}
          </Stack>
        )}

        <BookingActionButtons
          request={request}
          onUpdateBookingRequestStatus={onUpdateBookingRequestStatus}
          onUpdateBookingLifecycle={onUpdateBookingLifecycle}
        />
      </CardContent>
    </Card>
  );
}

function AttentionItem({
  listing,
  onReviewRequests,
  onReviewMessages,
  onResolveAvailability,
}) {
  const chips = [
    listing.pending > 0 && { label: `${listing.pending} pending`, color: "warning" },
    listing.waitlisted > 0 && { label: `${listing.waitlisted} waitlisted`, color: "info" },
    listing.unreadMessages > 0 && { label: `${listing.unreadMessages} unread`, color: "error" },
    listing.postBookingActionRequired && !listing.hasBlockingBooking && {
      label: "Availability decision",
      color: "warning",
    },
  ].filter(Boolean);

  const hasOpenRequests = listing.pending > 0 || listing.waitlisted > 0;

  return (
    <Card
      elevation={0}
      sx={{ border: "1px solid", borderColor: "divider", borderRadius: 4 }}
    >
      <CardContent sx={{ p: 2.25 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          alignItems={{ xs: "flex-start", sm: "center" }}
          justifyContent="space-between"
        >
          <Box>
            <Typography variant="h6">{listing.title}</Typography>
            <Typography variant="body2" color="text.secondary">
              {listing.location}
            </Typography>
          </Box>

          <Stack className="storet-host-wrap-row" direction="row" spacing={1} useFlexGap flexWrap="wrap">
            {chips.map((chip) => (
              <Chip
                key={chip.label}
                label={chip.label}
                color={chip.color}
                size="small"
                sx={{ fontWeight: 800 }}
              />
            ))}
          </Stack>
        </Stack>

        <Stack className="storet-host-wrap-row" direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 2 }}>
          {hasOpenRequests && (
            <Button
              variant="contained"
              size="small"
              startIcon={<PendingActionsRoundedIcon />}
              onClick={onReviewRequests}
            >
              Review requests
            </Button>
          )}

          {listing.unreadMessages > 0 && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<MailRoundedIcon />}
              onClick={onReviewMessages}
            >
              Review messages
            </Button>
          )}

          {listing.postBookingActionRequired && !listing.hasBlockingBooking && (
            <Button
              variant="contained"
              color="warning"
              size="small"
              startIcon={<TaskAltRoundedIcon />}
              onClick={onResolveAvailability}
            >
              Choose availability
            </Button>
          )}

          <Button
            component={RouterLink}
            to={buildListingPath(listing.id)}
            variant="text"
            size="small"
            endIcon={<ArrowForwardRoundedIcon />}
          >
            View listing
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

function ListingPerformanceCard({ listing }) {
  const requestProgress = Math.min(100, listing.totalRequests * 20);
  const bookedProgress = listing.totalRequests > 0 ? (listing.confirmed / listing.totalRequests) * 100 : 0;

  return (
    <Card
      elevation={0}
      sx={{
        height: "100%",
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 4,
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", justifyContent: "space-between", "& > :first-child": { minWidth: 0 }, "& > .MuiChip-root": { flexShrink: 0 } }}>
          <Box>
            <Typography variant="h6">{listing.title}</Typography>
            <Typography variant="body2" color="text.secondary">
              {listing.location}
            </Typography>
          </Box>

          <Chip
            icon={<StarRoundedIcon sx={{ color: "rating.main" }} />}
            label={
              getListingReviewCount(listing) > 0
                ? `${getListingRating(listing).toFixed(1)} (${getListingReviewCount(listing)})`
                : "No reviews"
            }
            variant="outlined"
            size="small"
            sx={{ fontWeight: 800, "& .MuiChip-icon": { color: "rating.main" } }}
          />
        </Stack>

        <Box sx={{ my: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.75, display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", alignItems: "center", gap: 2, "& > :last-child": { textAlign: "right", fontVariantNumeric: "tabular-nums" } }}>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 800 }}>
              Request activity
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 900 }}>
              {listing.totalRequests} total
            </Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={requestProgress}
            sx={{ height: 8, borderRadius: 999, mb: 1.5 }}
          />

          <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.75, display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", alignItems: "center", gap: 2, "& > :last-child": { textAlign: "right", fontVariantNumeric: "tabular-nums" } }}>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 800 }}>
              Confirmed bookings
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 900 }}>
              {listing.confirmed}
            </Typography>
          </Stack>
          <LinearProgress
            color="success"
            variant="determinate"
            value={bookedProgress}
            sx={{ height: 8, borderRadius: 999 }}
          />
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(2, 1fr)",
            gap: 1,
          }}
        >
          <MetricPill label="Pending" value={listing.pending} />
          <MetricPill label="Waitlisted" value={listing.waitlisted} />
          <MetricPill label="Messages" value={listing.messageCount} />
          <MetricPill label="Booked est." value={formatMoney(listing.bookedEstimate)} />
        </Box>

        <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
          <Button
            component={RouterLink}
            to={buildListingPath(listing.id)}
            variant="outlined"
            size="small"
            startIcon={<VisibilityRoundedIcon />}
          >
            View
          </Button>
          <Button
            component={RouterLink}
            to={APP_ROUTES.createListing}
            variant="text"
            size="small"
            endIcon={<ArrowForwardRoundedIcon />}
          >
            Create similar
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

function MessageCard({ message, onUpdateHostMessageStatus }) {
  const isRead = message.status === "Read";

  return (
    <Card
      elevation={0}
      sx={{ border: "1px solid", borderColor: "divider", borderRadius: 4 }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          sx={{ mb: 1 }}
        >
          <Chip
            icon={<MailRoundedIcon />}
            label={message.status}
            color={isRead ? "default" : "primary"}
            size="small"
            sx={{ fontWeight: 800 }}
          />
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 800 }}>
            {formatDateTime(message.submittedAt)}
          </Typography>
        </Stack>

        <Typography variant="h6">{message.listingTitle}</Typography>
        <Typography color="text.secondary" sx={{ mb: 1 }}>
          From {message.senderName || "Renter"} · {message.senderEmail || "No email"}
        </Typography>
        <Typography sx={{ mb: 2 }}>{message.message}</Typography>

        <Stack className="storet-host-wrap-row" direction="row" spacing={1} useFlexGap flexWrap="wrap">
          <Button
            variant={isRead ? "outlined" : "contained"}
            size="small"
            startIcon={<MailRoundedIcon />}
            onClick={() => onUpdateHostMessageStatus(message.id, isRead ? "Unread" : "Read")}
          >
            Mark {isRead ? "unread" : "read"}
          </Button>
          <Button
            component={RouterLink}
            to={buildListingPath(message.listingId)}
            variant="text"
            size="small"
            endIcon={<ArrowForwardRoundedIcon />}
          >
            Open listing
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}


function AnalyticsBarList({ title, description, icon, items, valueFormatter = (value) => value }) {
  const safeItems = Array.isArray(items) ? items : [];
  const maxValue = Math.max(...safeItems.map((item) => Number(item.value || 0)), 1);

  return (
    <Card
      elevation={0}
      sx={{ height: "100%", border: "1px solid", borderColor: "divider", borderRadius: 5 }}
    >
      <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
        <Stack direction="row" spacing={1.5} alignItems="flex-start" sx={{ mb: 2 }}>
          <Box
            sx={(theme) => ({
              width: 42,
              height: 42,
              borderRadius: 3,
              display: "grid",
              placeItems: "center",
              color: "primary.main",
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              flexShrink: 0,
            })}
          >
            {icon}
          </Box>
          <Box>
            <Typography variant="h5">{title}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
              {description}
            </Typography>
          </Box>
        </Stack>

        {safeItems.length > 0 ? (
          <Stack spacing={1.5}>
            {safeItems.map((item) => {
              const value = Number(item.value || 0);
              const percent = maxValue > 0 ? Math.min(100, (value / maxValue) * 100) : 0;

              return (
                <Box key={item.key || item.label}>
                  <Stack direction="row" justifyContent="space-between" spacing={2} sx={{ mb: 0.75, minWidth: 0,
                    "& > :first-of-type": { minWidth: 0 },
                    "& > :last-child": { ml: "auto", textAlign: "right", fontVariantNumeric: "tabular-nums" } }}>
                    <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 800 }}>
                      {item.label}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 900 }}>
                      {valueFormatter(value, item)}
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={percent}
                    sx={{ height: 8, borderRadius: 999 }}
                  />
                </Box>
              );
            })}
          </Stack>
        ) : (
          <Typography color="text.secondary">
            Analytics will populate as Stripe payments and booking activity come in.
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

function HostListingCard({
  listing,
  onDeleteListing,
  onToggleListingStatus,
  onResolveAvailability,
  hasBlockingBooking,
  payoutStatus,
}) {
  const isDraft = listing.status === LISTING_STATUSES.DRAFT;
  const isPaused = listing.status === LISTING_STATUSES.PAUSED;
  const isAwaitingAvailabilityDecision = Boolean(
    listing.postBookingActionRequired && !hasBlockingBooking
  );
  const isUnavailableForRental =
    listing.availabilityStatus === AVAILABILITY_STATUSES.UNAVAILABLE;
  const isOccupied =
    !isAwaitingAvailabilityDecision &&
    isUnavailableForRental &&
    hasBlockingBooking;
  const canActivateListing = Boolean(payoutStatus?.isReady);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const statusLabel = isDraft
    ? "Draft"
    : isPaused
    ? "Paused"
    : isAwaitingAvailabilityDecision
    ? "Action needed"
    : isOccupied
    ? "Occupied"
    : "Active";
  const statusColor = isDraft
    ? "warning"
    : isPaused
    ? "default"
    : isAwaitingAvailabilityDecision
    ? "warning"
    : isOccupied
    ? "info"
    : "success";
  const statusMetric = isDraft
    ? "Draft"
    : isPaused
    ? "Paused"
    : isAwaitingAvailabilityDecision
    ? "Choose next status"
    : isOccupied
    ? "Hidden during rental"
    : "Live";

  function handleConfirmDelete() {
    if (hasBlockingBooking) {
      return;
    }

    onDeleteListing(listing.id);
  }

  return (
    <>
      <AlertDialog
        open={deleteDialogOpen && !hasBlockingBooking}
        onOpenChange={setDeleteDialogOpen}
        title="Delete listing?"
        description={`Delete "${listing.title}"? This will remove the listing and its related activity.`}
        cancelText="Keep listing"
        actionText="Delete listing"
        actionColor="error"
        onAction={handleConfirmDelete}
      />

      <Card
      elevation={0}
      sx={{
        height: "100%",
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 4,
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1} useFlexGap sx={{ mb: 1.5, flexWrap: "wrap" }}>
          <Chip
            label={listing.listingType || listing.type || "Private host"}
            color="primary"
            variant="outlined"
            size="small"
            sx={{ fontWeight: 800 }}
          />
          <Chip
            label={statusLabel}
            color={statusColor}
            size="small"
            sx={{ fontWeight: 800 }}
          />
        </Stack>

        <Typography variant="h6">{listing.title}</Typography>
        <Typography color="text.secondary" sx={{ mt: 0.25 }}>
          {listing.location}
        </Typography>

        <Box component="dl" sx={{ display: "grid", m: 0, my: 2, py: 1.5,
          gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "minmax(0, 1.6fr) repeat(3, minmax(0, 1fr))" },
          columnGap: 2.5, rowGap: 1.5, borderTop: "1px solid", borderBottom: "1px solid", borderColor: "divider" }}>
          {[
            ["Rates", listing.pricingSummary || listing.priceDisplay || "$0/month"],
            ["Booking", listing.instantBook ? "Instant" : listing.waitlist ? "Waitlist" : "Approval"],
            ["Waitlist", listing.waitlist ? "Enabled" : "Disabled"],
            ["Status", statusMetric],
          ].map(([label, value]) => (
            <Box key={label} sx={{ minWidth: 0 }}>
              <Typography component="dt" variant="caption" color="text.secondary" sx={{ mb: 0.5 }}>{label}</Typography>
              <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 700, lineHeight: 1.6, overflowWrap: "anywhere" }}>{value}</Typography>
            </Box>
          ))}
        </Box>

        <Stack className="storet-host-listing-actions" direction="row" spacing={0.75} useFlexGap flexWrap="wrap"
          sx={{ flexWrap: "wrap", alignItems: "center", "& .MuiButton-root": { px: 1.25, py: 0.375, minHeight: 28, fontSize: "0.75rem" },
            "& .MuiButton-startIcon": { mr: 0.5, "& > *:nth-of-type(1)": { fontSize: 16 } } }}>
          <Button
            component={RouterLink}
            to={buildListingPath(listing.id)}
            variant="outlined"
            size="small"
            startIcon={<VisibilityRoundedIcon />}
          >
            View
          </Button>



          <ListingEditActions listing={listing} />
          <ListingCalendarManager listing={listing} />

          {isAwaitingAvailabilityDecision ? (
            <Button
              variant="contained"
              color="warning"
              size="small"
              startIcon={<TaskAltRoundedIcon />}
              onClick={() => onResolveAvailability(listing.id)}
            >
              Set availability
            </Button>
          ) : (
            <Button
              variant="outlined"
              color={isDraft || isPaused ? "success" : "warning"}
              size="small"
              startIcon={
                hasBlockingBooking ? (
                  <HourglassTopRoundedIcon />
                ) : isDraft || isPaused ? (
                  <PlayCircleRoundedIcon />
                ) : (
                  <PauseCircleRoundedIcon />
                )
              }
              onClick={() => {
                if (!hasBlockingBooking) {
                  onToggleListingStatus(listing.id);
                }
              }}
              disabled={
                hasBlockingBooking ||
                ((isDraft || isPaused) && !canActivateListing)
              }
            >
              {hasBlockingBooking
                ? "In use"
                : isDraft
                ? canActivateListing
                  ? "Activate"
                  : "Set up payouts"
                : isPaused
                ? canActivateListing
                  ? "Resume"
                  : "Set up payouts"
                : "Pause"}
            </Button>
          )}

          <Button
            variant="outlined"
            color="error"
            size="small"
            startIcon={<DeleteRoundedIcon />}
            onClick={() => {
              if (!hasBlockingBooking) {
                setDeleteDialogOpen(true);
              }
            }}
            disabled={hasBlockingBooking}
          >
            Delete
          </Button>
        </Stack>

        {hasBlockingBooking && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mt: 1.25, fontWeight: 700 }}
          >
            Pause and delete are unavailable while this listing has a current rental.
          </Typography>
        )}
      </CardContent>
    </Card>
    </>
  );
}

function HostDashboardPanel({
  myListings,
  bookingRequests,
  hostMessages,
  onDeleteListing,
  onToggleListingStatus,
  onUpdateBookingRequestStatus,
  onUpdateBookingLifecycle,
  onUpdateHostMessageStatus,
}) {
  const storetApp = useOptionalStoretApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [expandedSections, setExpandedSections] = useState({
    [DASHBOARD_SECTIONS.attention]: true,
    [DASHBOARD_SECTIONS.requests]: true,
    [DASHBOARD_SECTIONS.listings]: false,
    [DASHBOARD_SECTIONS.active]: false,
    [DASHBOARD_SECTIONS.messages]: false,
    [DASHBOARD_SECTIONS.analytics]: false,
  });
  const [activeSection, setActiveSection] = useState(DASHBOARD_SECTIONS.attention);
  const sectionJumpFrame = useRef(null);
  const pendingSectionJump = useRef(null);

  useEffect(() => () => {
    if (sectionJumpFrame.current !== null) window.cancelAnimationFrame(sectionJumpFrame.current);
  }, []);
  const [bookingTab, setBookingTab] = useState(BOOKING_TABS[0].key);
  const [showAllBookings, setShowAllBookings] = useState(false);
  const [showAllListings, setShowAllListings] = useState(false);
  const [showAllMessages, setShowAllMessages] = useState(false);
  const [showAllPerformance, setShowAllPerformance] = useState(false);
  const [payoutActionError, setPayoutActionError] = useState("");
  const [payoutInfoDialogOpen, setPayoutInfoDialogOpen] = useState(false);
  const [payoutSetupIsStarting, setPayoutSetupIsStarting] = useState(false);
  const [payoutStatusIsRefreshing, setPayoutStatusIsRefreshing] = useState(false);
  const [showPayoutSuccess, setShowPayoutSuccess] = useState(false);
  const [payoutManagementIsOpening, setPayoutManagementIsOpening] = useState(false);
  const refreshPayoutStatusRef = usePayoutRef(storetApp?.actions?.refreshHostPayoutStatus);
  refreshPayoutStatusRef.current = storetApp?.actions?.refreshHostPayoutStatus;
  const [availabilityDecisionListingId, setAvailabilityDecisionListingId] = useState("");
  const [deferredAvailabilityDecisionIds, setDeferredAvailabilityDecisionIds] = useState([]);
  const [availabilityDecisionError, setAvailabilityDecisionError] = useState("");
  const [availabilityDecisionIsSaving, setAvailabilityDecisionIsSaving] = useState(false);

  const safeMyListings = Array.isArray(myListings)
    ? myListings
    : storetApp?.userListings ?? [];
  const sortedBookingRequests = sortBookingRequestsByNewest(
    bookingRequests ?? storetApp?.hostBookingRequests ?? []
  );
  const safeHostMessages = Array.isArray(hostMessages)
    ? hostMessages
    : storetApp?.hostDashboardMessages ?? [];
  const payoutStatus = storetApp?.hostPayoutStatus || getHostPayoutStatus(storetApp?.currentUser);
  const payoutUserId = storetApp?.currentUser?.id;
  const previousPayoutState = usePayoutRef({ userId: payoutUserId, isReady: payoutStatus.isReady });

  useEffect(() => {
    const previous = previousPayoutState.current;
    if (payoutUserId && previous.userId === payoutUserId && !previous.isReady && payoutStatus.isReady) {
      setShowPayoutSuccess(true);
    } else if (previous.userId !== payoutUserId || !payoutStatus.isReady) {
      setShowPayoutSuccess(false);
    }
    previousPayoutState.current = { userId: payoutUserId, isReady: payoutStatus.isReady };
  }, [payoutUserId, payoutStatus.isReady]);

  const backendAnalytics = storetApp?.hostAnalytics || null;
  const backendSummary = backendAnalytics?.summary || {};
  const backendListingAnalytics = Array.isArray(backendAnalytics?.listingAnalytics)
    ? backendAnalytics.listingAnalytics
    : [];
  const monthlyRevenueItems = Array.isArray(backendAnalytics?.monthlyRevenue)
    ? backendAnalytics.monthlyRevenue.map((item) => ({
        key: item.month || item.label,
        label: item.label || item.month,
        value: item.revenue || 0,
        paymentCount: item.paymentCount || 0,
      }))
    : [];
  const statusBreakdownItems = (
    Array.isArray(backendAnalytics?.statusBreakdown) && backendAnalytics.statusBreakdown.length > 0
      ? backendAnalytics.statusBreakdown
      : getDefaultStatusBreakdown()
  ).map((item) => ({
    key: item.status,
    label: item.status,
    value: item.count || 0,
  }));

  const deleteListingAction =
    onDeleteListing || storetApp?.actions?.deleteListing || (() => {});
  const toggleListingStatusAction =
    onToggleListingStatus || storetApp?.actions?.toggleListingStatus || (() => {});
  const updateBookingRequestStatusAction =
    onUpdateBookingRequestStatus ||
    storetApp?.actions?.updateBookingRequestStatus ||
    (() => {});
  const updateBookingLifecycleAction =
    onUpdateBookingLifecycle ||
    storetApp?.actions?.updateBookingLifecycle ||
    (() => {});
  const resolveCompletedListingAvailabilityAction =
    storetApp?.actions?.resolveCompletedListingAvailability || (() => {});
  const updateHostMessageStatusAction =
    onUpdateHostMessageStatus ||
    storetApp?.actions?.updateHostMessageStatus ||
    (() => {});
  const blockingBookingListingIds = new Set(
    sortedBookingRequests
      .filter((request) =>
        LISTING_BLOCKING_BOOKING_STATUSES.includes(request.status)
      )
      .map((request) => String(request.listingId))
  );
  const pendingAvailabilityDecisionListings = safeMyListings.filter(
    (listing) =>
      listing.postBookingActionRequired &&
      !blockingBookingListingIds.has(String(listing.id))
  );
  const availabilityDecisionListing = safeMyListings.find(
    (listing) => String(listing.id) === String(availabilityDecisionListingId)
  );
  const nextPendingAvailabilityDecisionId = String(
    pendingAvailabilityDecisionListings.find(
      (listing) =>
        !deferredAvailabilityDecisionIds.includes(String(listing.id))
    )?.id || ""
  );

  function openAvailabilityDecision(listingId) {
    const normalizedId = String(listingId || "");

    if (!normalizedId) {
      return;
    }

    setDeferredAvailabilityDecisionIds((currentIds) =>
      currentIds.filter((id) => String(id) !== normalizedId)
    );
    setAvailabilityDecisionError("");
    setAvailabilityDecisionListingId(normalizedId);
  }

  function deferAvailabilityDecision() {
    if (availabilityDecisionListingId) {
      setDeferredAvailabilityDecisionIds((currentIds) =>
        currentIds.includes(availabilityDecisionListingId)
          ? currentIds
          : [...currentIds, availabilityDecisionListingId]
      );
    }

    setAvailabilityDecisionError("");
    setAvailabilityDecisionListingId("");
  }

  async function handleResolveCompletedListingAvailability(nextStatus) {
    if (!availabilityDecisionListing) {
      return;
    }

    setAvailabilityDecisionError("");
    setAvailabilityDecisionIsSaving(true);

    const result = await resolveCompletedListingAvailabilityAction(
      availabilityDecisionListing.id,
      nextStatus
    );

    setAvailabilityDecisionIsSaving(false);

    if (result?.ok === false || result?.error) {
      setAvailabilityDecisionError(
        result?.error || "We could not update this listing yet."
      );
      return;
    }

    setDeferredAvailabilityDecisionIds((currentIds) =>
      currentIds.filter(
        (id) => String(id) !== String(availabilityDecisionListing.id)
      )
    );
    setAvailabilityDecisionListingId("");
  }

  async function handleUpdateBookingLifecycle(requestId, status) {
    const targetRequest = sortedBookingRequests.find(
      (request) => String(request.id) === String(requestId)
    );

    if (
      targetRequest?.status === BOOKING_STATUSES.ACTIVE &&
      status === BOOKING_STATUSES.CANCELLED
    ) {
      return {
        ok: false,
        error: "Active rentals must be marked completed instead of cancelled.",
      };
    }

    const result = await updateBookingLifecycleAction(requestId, status);

    if (result?.ok === false || result?.error) {
      return result;
    }

    if (status === BOOKING_STATUSES.COMPLETED && targetRequest) {
      const hasOtherBlockingBooking = sortedBookingRequests.some(
        (request) =>
          String(request.id) !== String(requestId) &&
          String(request.listingId) === String(targetRequest.listingId) &&
          LISTING_BLOCKING_BOOKING_STATUSES.includes(request.status)
      );

      if (!hasOtherBlockingBooking) {
        openAvailabilityDecision(targetRequest.listingId);
      }
    }

    return result;
  }

  function handleOpenPayoutSetupInfo() {
    setPayoutActionError("");
    setPayoutInfoDialogOpen(true);
  }

  async function handleStartPayoutOnboarding() {
    const startPayoutOnboarding = storetApp?.actions?.startPayoutOnboarding;

    if (!startPayoutOnboarding) {
      setPayoutActionError("Stripe payout setup is not available yet.");
      return;
    }

    setPayoutActionError("");
    setPayoutSetupIsStarting(true);

    const result = await startPayoutOnboarding({
      returnPath: `${APP_ROUTES.hostDashboard}?payout=return`,
      refreshPath: `${APP_ROUTES.hostDashboard}?payout=refresh`,
    });

    if (result?.error) {
      setPayoutActionError(result.error);
      setPayoutSetupIsStarting(false);
    }
  }

  async function handleManagePayouts() {
    if (payoutManagementIsOpening) return;
    setPayoutActionError("");
    setPayoutManagementIsOpening(true);
    try {
      const response = await payoutService.createConnectLoginLink();
      if (response.error) throw response.error;
      const url = new URL(response.data?.url || "");
      if (url.protocol !== "https:" || url.hostname !== "connect.stripe.com") {
        throw new Error("Stripe did not return a valid payout settings link.");
      }
      window.location.assign(url.href);
    } catch (error) {
      setPayoutActionError(error.message || "Could not open payout settings. Please try again.");
      setPayoutManagementIsOpening(false);
    }
  }

  async function handleRefreshPayoutStatus() {
    const refreshHostPayoutStatus = storetApp?.actions?.refreshHostPayoutStatus;

    if (!refreshHostPayoutStatus) {
      setPayoutActionError("Payout status refresh is not available yet.");
      return;
    }

    setPayoutActionError("");
    setPayoutStatusIsRefreshing(true);

    const result = await refreshHostPayoutStatus();

    if (result?.error) {
      setPayoutActionError(result.error);
    }

    setPayoutStatusIsRefreshing(false);
  }

  useEffect(() => {
    const payoutReturnState = new URLSearchParams(location.search).get("payout");

    if (payoutReturnState !== "return" && payoutReturnState !== "refresh") {
      return undefined;
    }

    let isMounted = true;
    const refreshHostPayoutStatus = refreshPayoutStatusRef.current;

    async function refreshAfterStripeReturn() {
      if (!refreshHostPayoutStatus) {
        return;
      }

      setPayoutActionError("");
      setPayoutStatusIsRefreshing(true);

      const result = await refreshHostPayoutStatus();

      if (isMounted && result?.error) {
        setPayoutActionError(result.error);
      }

      if (isMounted) {
        if (payoutReturnState === "return" && result?.ok && result?.payoutStatus?.isReady) {
          setShowPayoutSuccess(true);
        }
        setPayoutStatusIsRefreshing(false);
        // Consume the return marker so a refresh cannot repeat the success notice.
        const nextSearch = new URLSearchParams(location.search);
        nextSearch.delete("payout");
        navigate({ pathname: APP_ROUTES.hostDashboard, search: nextSearch.toString(), hash: location.hash }, { replace: true });
      }
    }

    refreshAfterStripeReturn();

    return () => {
      isMounted = false;
    };
  }, [location.search, location.hash, navigate]);

  useEffect(() => {
    if (
      availabilityDecisionListingId ||
      availabilityDecisionIsSaving ||
      storetApp?.activityIsLoading
    ) {
      return;
    }

    if (nextPendingAvailabilityDecisionId) {
      setAvailabilityDecisionError("");
      setAvailabilityDecisionListingId(nextPendingAvailabilityDecisionId);
    }
  }, [
    availabilityDecisionIsSaving,
    availabilityDecisionListingId,
    nextPendingAvailabilityDecisionId,
    storetApp?.activityIsLoading,
  ]);

  const localDraftCount = safeMyListings.filter((listing) => listing.status === LISTING_STATUSES.DRAFT).length;
  const localActiveCount = safeMyListings.filter((listing) => listing.status === LISTING_STATUSES.ACTIVE).length;
  const localPausedCount = safeMyListings.filter((listing) => listing.status === LISTING_STATUSES.PAUSED).length;
  const localPendingRequestCount = sortedBookingRequests.filter(
    (request) => request.status === BOOKING_STATUSES.PENDING
  ).length;
  const localWaitlistedCount = sortedBookingRequests.filter(
    (request) => request.status === BOOKING_STATUSES.WAITLISTED
  ).length;
  const localUnreadMessageCount = safeHostMessages.filter((message) => message.status === "Unread").length;
  const localConfirmedCount = sortedBookingRequests.filter(
    (request) => request.status === BOOKING_STATUSES.CONFIRMED
  ).length;
  const localActiveBookingCount = sortedBookingRequests.filter(
    (request) => request.status === BOOKING_STATUSES.ACTIVE
  ).length;
  const localCompletedCount = sortedBookingRequests.filter(
    (request) => request.status === BOOKING_STATUSES.COMPLETED
  ).length;

  // The top dashboard cards should reflect the live React state immediately.
  // Backend analytics are a snapshot and can lag until the RPC is refreshed, so keep
  // analytics-only metrics below on backend values but use local state for these cards.
  const draftCount = localDraftCount;
  const activeCount = localActiveCount;
  const pausedCount = localPausedCount;
  const pendingRequestCount = localPendingRequestCount;
  const waitlistedCount = localWaitlistedCount;
  const unreadMessageCount = localUnreadMessageCount;
  const confirmedCount = localConfirmedCount;
  const activeBookingCount = localActiveBookingCount;
  const completedCount = localCompletedCount;

  const approvedLikeCount = sortedBookingRequests.filter((request) =>
    APPROVED_OR_BETTER_STATUSES.includes(request.status)
  ).length;

  const localConversionRate =
    sortedBookingRequests.length > 0
      ? (approvedLikeCount / sortedBookingRequests.length) * 100
      : 0;

  const localBookedVolumeEstimate = sortedBookingRequests.reduce((total, request) => {
    if (!BOOKED_STATUSES.includes(request.status)) {
      return total;
    }

    return total + getPriceValue(request.storageTotal ?? request.listingPrice);
  }, 0);

  const localAverageRating =
    safeMyListings.length > 0
      ? safeMyListings.reduce((sum, listing) => sum + getListingRating(listing), 0) /
        safeMyListings.length
      : 0;

  const conversionRate = getHostAnalyticsSummaryValue(backendSummary, "conversionRate", localConversionRate);
  const bookedVolumeEstimate = getHostAnalyticsSummaryValue(
    backendSummary,
    "grossRevenue",
    localBookedVolumeEstimate
  );
  const averageRating = getHostAnalyticsSummaryValue(backendSummary, "averageRating", localAverageRating);
  const savedListingsCount = getHostAnalyticsSummaryValue(backendSummary, "savedListings", 0);

  const listingAnalytics = safeMyListings
    .map((listing) => {
      const listingRequests = sortedBookingRequests.filter(
        (request) => String(request.listingId) === String(listing.id)
      );
      const listingMessages = safeHostMessages.filter(
        (message) => String(message.listingId) === String(listing.id)
      );

      const pending = listingRequests.filter(
        (request) => request.status === BOOKING_STATUSES.PENDING
      ).length;

      const waitlisted = listingRequests.filter(
        (request) => request.status === BOOKING_STATUSES.WAITLISTED
      ).length;

      const approved = listingRequests.filter((request) =>
        APPROVED_OR_BETTER_STATUSES.includes(request.status)
      ).length;

      const confirmed = listingRequests.filter((request) =>
        BOOKED_STATUSES.includes(request.status)
      ).length;

      const completed = listingRequests.filter(
        (request) => request.status === BOOKING_STATUSES.COMPLETED
      ).length;

      const unreadMessages = listingMessages.filter((message) => message.status === "Unread").length;
      const bookedEstimate = listingRequests.reduce((sum, request) => {
        if (!BOOKED_STATUSES.includes(request.status)) {
          return sum;
        }

        return sum + getPriceValue(request.storageTotal ?? request.listingPrice);
      }, 0);

      return {
        ...listing,
        hasBlockingBooking: listingRequests.some((request) =>
          LISTING_BLOCKING_BOOKING_STATUSES.includes(request.status)
        ),
        totalRequests: listingRequests.length,
        pending,
        waitlisted,
        approved,
        confirmed,
        completed,
        unreadMessages,
        messageCount: listingMessages.length,
        bookedEstimate,
      };
    })
    .sort((a, b) => {
      if (b.confirmed !== a.confirmed) {
        return b.confirmed - a.confirmed;
      }

      if (b.totalRequests !== a.totalRequests) {
        return b.totalRequests - a.totalRequests;
      }

      return getListingRating(b) - getListingRating(a);
    });

  const backendListingAnalyticsById = new Map(
    backendListingAnalytics.map((listing) => [
      String(listing.listingId || listing.id),
      listing,
    ])
  );

  // Keep the dashboard responsive by treating the current React state as the source
  // of truth for listing status, requests, and messages. The analytics RPC enriches
  // those live rows with backend-only values such as saved counts and paid revenue.
  const displayedListingAnalytics = listingAnalytics.map((localListing) => {
    const backendListing = backendListingAnalyticsById.get(String(localListing.id));

    return {
      ...(backendListing || {}),
      ...localListing,
      id: localListing.id,
      savedCount: backendListing?.savedCount ?? 0,
      paidRevenueCents: backendListing?.paidRevenueCents ?? 0,
      paidRevenue: backendListing?.paidRevenue ?? 0,
      bookedEstimate: backendListing?.paidRevenue ?? localListing.bookedEstimate ?? 0,
    };
  });

  const attentionListings = displayedListingAnalytics.filter(
    (listing) =>
      listing.pending > 0 ||
      listing.waitlisted > 0 ||
      listing.unreadMessages > 0 ||
      (listing.postBookingActionRequired &&
        !blockingBookingListingIds.has(String(listing.id)))
  );

  const actionNeededCount =
    pendingRequestCount +
    waitlistedCount +
    unreadMessageCount +
    pendingAvailabilityDecisionListings.length;

  const confirmedAndActiveRequests = sortedBookingRequests.filter((request) =>
    [BOOKING_STATUSES.CONFIRMED, BOOKING_STATUSES.ACTIVE].includes(request.status)
  );

  const bookingTabCounts = BOOKING_TABS.reduce((counts, tab) => {
    counts[tab.key] = sortedBookingRequests.filter((request) => tab.statuses.includes(request.status)).length;
    return counts;
  }, {});

  const selectedBookingTab = BOOKING_TABS.find((tab) => tab.key === bookingTab) || BOOKING_TABS[0];
  const selectedBookingRequests = sortedBookingRequests.filter((request) =>
    selectedBookingTab.statuses.includes(request.status)
  );
  const visibleBookingRequests = showAllBookings
    ? selectedBookingRequests
    : selectedBookingRequests.slice(0, DEFAULT_VISIBLE_ITEMS);
  const visibleListings = showAllListings
    ? safeMyListings
    : safeMyListings.slice(0, DEFAULT_VISIBLE_ITEMS);
  const visibleMessages = showAllMessages
    ? safeHostMessages
    : safeHostMessages.slice(0, DEFAULT_VISIBLE_ITEMS);
  const visiblePerformanceListings = showAllPerformance
    ? displayedListingAnalytics
    : displayedListingAnalytics.slice(0, DEFAULT_VISIBLE_ITEMS);

  function toggleSection(sectionId) {
    pendingSectionJump.current = null;
    if (sectionJumpFrame.current !== null) window.cancelAnimationFrame(sectionJumpFrame.current);
    setActiveSection(sectionId);
    setExpandedSections((current) => ({
      ...current,
      [sectionId]: !current[sectionId],
    }));
  }

  function scrollToSection(sectionId) {
    if (sectionJumpFrame.current !== null) window.cancelAnimationFrame(sectionJumpFrame.current);
    sectionJumpFrame.current = window.requestAnimationFrame(() => {
      sectionJumpFrame.current = null;
      if (pendingSectionJump.current !== sectionId) return;
      pendingSectionJump.current = null;
      const section = document.getElementById(sectionId);
      if (!section) return;
      const navbarHeight = document.querySelector(".MuiAppBar-root")?.getBoundingClientRect().height || 0;
      const top = section.getBoundingClientRect().top + window.scrollY - navbarHeight - 16;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "instant" : "smooth" });
    });
  }

  function openSection(sectionId) {
    setActiveSection(sectionId);
    pendingSectionJump.current = sectionId;
    setExpandedSections((current) => ({ ...current, [sectionId]: true }));
    // A closed section must finish expanding before the page can scroll to its final position.
    if (expandedSections[sectionId]) scrollToSection(sectionId);
  }

  function handleSectionEntered(sectionId) {
    if (pendingSectionJump.current === sectionId) scrollToSection(sectionId);
  }

  function handleBookingTabChange(event, nextTab) {
    setBookingTab(nextTab);
    setShowAllBookings(false);
  }


  return (
    <>
      <AlertDialog
        open={payoutInfoDialogOpen}
        onOpenChange={setPayoutInfoDialogOpen}
        title="Before you continue to Stripe"
        description="Stripe needs to verify hosts before Storet can send rental payouts. Most hosts should select Individual unless they are listing through a registered business."
        cancelText="Not now"
        actionText="Continue to Stripe"
        onAction={handleStartPayoutOnboarding}
      >
        <Stack spacing={1}>
          <Typography variant="body2" color="text.secondary">
            Stripe may ask for your date of birth, SSN details, and bank account or debit card information for identity verification, tax/compliance checks, and payouts.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Storet does not collect, see, or store your SSN or bank account details. Those details are handled directly by Stripe Express.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            For professional details, we prefill the activity as renting out storage space through Storet. In local testing, Stripe may still ask for a website because it requires a real public website URL and will not accept localhost.
          </Typography>
        </Stack>
      </AlertDialog>

      <MuiDialog
        open={Boolean(availabilityDecisionListing)}
        onClose={deferAvailabilityDecision}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            borderRadius: 4,
            border: "1px solid",
            borderColor: "divider",
            boxShadow: "0 24px 80px rgba(15, 23, 42, 0.28)",
          },
        }}
      >
        <DialogTitle sx={{ pb: 1, fontWeight: 950, letterSpacing: "-0.03em" }}>
          Make this listing available again?
        </DialogTitle>

        <DialogContent>
          <Stack spacing={2}>
            <Typography color="text.secondary" lineHeight={1.7}>
              The rental for <strong>{availabilityDecisionListing?.title}</strong> is complete.
              Storet will keep the listing hidden from Explore until you choose what should happen next.
            </Typography>

            <Alert severity="info" sx={{ borderRadius: 3 }}>
              Keep it active to return it to Explore now, or pause it if you are not ready for another renter.
            </Alert>

            {availabilityDecisionError && (
              <Alert severity="error" sx={{ borderRadius: 3 }}>
                {availabilityDecisionError}
              </Alert>
            )}
          </Stack>
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            pb: 2.5,
            pt: 1,
            gap: 1,
            flexWrap: "wrap",
          }}
        >
          <Button
            color="inherit"
            onClick={deferAvailabilityDecision}
            disabled={availabilityDecisionIsSaving}
          >
            Decide later
          </Button>
          <Button
            variant="outlined"
            color="warning"
            startIcon={<PauseCircleRoundedIcon />}
            onClick={() =>
              handleResolveCompletedListingAvailability(
                LISTING_STATUSES.PAUSED
              )
            }
            disabled={availabilityDecisionIsSaving}
          >
            Pause listing
          </Button>
          <Button
            variant="contained"
            startIcon={
              availabilityDecisionIsSaving ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <PlayCircleRoundedIcon />
              )
            }
            onClick={() =>
              handleResolveCompletedListingAvailability(
                LISTING_STATUSES.ACTIVE
              )
            }
            disabled={availabilityDecisionIsSaving}
          >
            Keep active
          </Button>
        </DialogActions>
      </MuiDialog>

      <Box className="storet-host-page" sx={{ minHeight: "100vh", bgcolor: "background.default", pb: 6 }}>
      <Box
        sx={(theme) => ({
          borderBottom: "1px solid",
          borderColor: "divider",
          background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.1)} 0%, ${theme.palette.background.paper} 55%, ${alpha(theme.palette.success.main, 0.1)} 100%)`,
        })}
      >
        <Container maxWidth="lg" sx={{ py: { xs: 4, md: 5 } }}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={3}
            alignItems={{ xs: "flex-start", md: "center" }}
            justifyContent="space-between"
          >
            <Box>
              <Typography
                variant="h2"
                sx={{ fontSize: { xs: "2.25rem", md: "3.25rem" }, lineHeight: 1 }}
              >
                Manage your spaces with less guesswork.
              </Typography>

              <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: 720, fontSize: "1.05rem" }}>
                Review renter requests, monitor listing performance, and quickly see what needs your attention next.
              </Typography>
              <Stack direction="row" spacing={1.25} useFlexGap flexWrap="wrap" sx={{ mt: 2.5, flexWrap: "wrap", alignItems: "center" }}>
                <Button
                  component={RouterLink}
                  to={APP_ROUTES.createListing}
                  variant="contained"
                  size="small"
                  startIcon={<AddHomeWorkRoundedIcon />}
                >
                  Create listing
                </Button>
                {payoutStatus.isReady && (
                  <Button variant="outlined" size="small" startIcon={<PaidRoundedIcon />}
                    onClick={handleManagePayouts} disabled={payoutManagementIsOpening || payoutStatusIsRefreshing}>
                    {payoutManagementIsOpening ? "Opening Stripe..." : "Manage payouts"}
                  </Button>
                )}
              </Stack>
            </Box>


          </Stack>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ mt: { xs: 3, md: 4 } }}>
        {storetApp?.hostAnalyticsError && (
          <Alert severity="warning" sx={{ mb: 2, borderRadius: 3 }}>
            {storetApp.hostAnalyticsError}
          </Alert>
        )}

        {storetApp?.hostAnalyticsAreLoading && !backendAnalytics && (
          <Stack spacing={1.25} sx={{ mb: 3 }}>
            <Skeleton variant="rounded" height={72} />
            <Skeleton variant="rounded" height={72} />
          </Stack>
        )}

        {(!payoutStatus.isReady || showPayoutSuccess) && <PayoutStatusBanner
          payoutStatus={payoutStatus}
          draftCount={draftCount}
          onSetupPayouts={handleStartPayoutOnboarding}
          onRefreshPayoutStatus={handleRefreshPayoutStatus}
          isStarting={payoutSetupIsStarting}
          isRefreshing={payoutStatusIsRefreshing}
          actionError={payoutActionError}
        />}
        {payoutStatus.isReady && !showPayoutSuccess && payoutActionError && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setPayoutActionError("")}>
            {payoutActionError}
          </Alert>
        )}

        <Box
          className="storet-stats-grid"
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              lg: "repeat(4, 1fr)",
            },
            gap: 2,
            mb: 2,
          }}
        >
          <StatCard
            icon={<WarningAmberRoundedIcon />}
            label="Needs attention"
            value={actionNeededCount}
            helper="Pending, waitlisted, or unread"
            tone={actionNeededCount > 0 ? "warning" : "success"}
            onClick={() => openSection(DASHBOARD_SECTIONS.attention)}
          />
          <StatCard
            icon={<Inventory2RoundedIcon />}
            label="Hosted listings"
            value={safeMyListings.length}
            helper={`${activeCount} active · ${draftCount} draft · ${pausedCount} paused`}
            onClick={() => openSection(DASHBOARD_SECTIONS.listings)}
          />
          <StatCard
            icon={<PendingActionsRoundedIcon />}
            label="Open requests"
            value={pendingRequestCount + waitlistedCount}
            helper={`${pendingRequestCount} pending · ${waitlistedCount} waitlisted`}
            tone="warning"
            onClick={() => openSection(DASHBOARD_SECTIONS.requests)}
          />
          <StatCard
            icon={<TaskAltRoundedIcon />}
            label="Confirmed / active"
            value={confirmedCount + activeBookingCount}
            helper={`${completedCount} completed rentals`}
            tone="success"
            onClick={() => openSection(DASHBOARD_SECTIONS.active)}
          />
        </Box>

        <Box
          sx={{
            display: { xs: "block", md: "grid" },
            gridTemplateColumns: { md: "220px minmax(0, 1fr)" },
            gap: 3,
            alignItems: "start",
          }}
        >
          <Box
            sx={{
              position: { md: "sticky" },
              top: { md: 96 },
              zIndex: 2,
              mb: { xs: 3, md: 0 },
            }}
          >
            <DashboardSectionNav
              activeSection={activeSection}
              onOpenSection={openSection}
              counts={{
                actionNeededCount,
                listingCount: safeMyListings.length,
                requestCount: sortedBookingRequests.length,
                activeRentalCount: confirmedAndActiveRequests.length,
                messageCount: safeHostMessages.length,
              }}
            />
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <DashboardSection
          id={DASHBOARD_SECTIONS.attention}
          eyebrow="Focus area"
          title="Needs attention"
          description="Open renter requests, unread messages, and completed-rental availability decisions."
          expanded={expandedSections[DASHBOARD_SECTIONS.attention]}
          onToggle={() => toggleSection(DASHBOARD_SECTIONS.attention)}
          onEntered={() => handleSectionEntered(DASHBOARD_SECTIONS.attention)}
          summary={
            <Chip
              label={actionNeededCount > 0 ? `${actionNeededCount} items` : "Caught up"}
              color={actionNeededCount > 0 ? "warning" : "success"}
              size="small"
              sx={{ fontWeight: 900 }}
            />
          }
        >
          {attentionListings.length > 0 ? (
            <Stack spacing={1.5}>
              {attentionListings.map((listing) => (
                <AttentionItem
                  key={listing.id}
                  listing={listing}
                  onReviewRequests={() => {
                    setBookingTab(listing.pending > 0 ? "pending" : "waitlisted");
                    setShowAllBookings(false);
                    openSection(DASHBOARD_SECTIONS.requests);
                  }}
                  onReviewMessages={() => openSection(DASHBOARD_SECTIONS.messages)}
                  onResolveAvailability={() =>
                    openAvailabilityDecision(listing.id)
                  }
                />
              ))}
            </Stack>
          ) : (
            <EmptyState
              icon={<CheckCircleRoundedIcon />}
              title="No urgent host items right now"
              description="Your hosted spaces currently look caught up."
            />
          )}
        </DashboardSection>

        <DashboardSection
          id={DASHBOARD_SECTIONS.requests}
          eyebrow="Requests"
          title="Reservation requests & bookings"
          description="Use the tabs to focus on one booking status at a time."
          expanded={expandedSections[DASHBOARD_SECTIONS.requests]}
          onToggle={() => toggleSection(DASHBOARD_SECTIONS.requests)}
          onEntered={() => handleSectionEntered(DASHBOARD_SECTIONS.requests)}
          summary={
            <Stack className="storet-host-wrap-row" direction="row" spacing={1} useFlexGap flexWrap="wrap">
              <Chip label={`${pendingRequestCount} pending`} color="warning" size="small" sx={{ fontWeight: 900 }} />
              <Chip label={`${waitlistedCount} waitlisted`} color="info" size="small" sx={{ fontWeight: 900 }} />
            </Stack>
          }
        >
          {sortedBookingRequests.length > 0 ? (
            <Stack spacing={2}>
              <Tabs
                value={bookingTab}
                onChange={handleBookingTabChange}
                variant="scrollable"
                scrollButtons="auto"
                sx={{
                  borderBottom: "1px solid",
                  borderColor: "divider",
                  minHeight: 44,
                  "& .MuiTab-root": { fontWeight: 900, minHeight: 44 },
                }}
              >
                {BOOKING_TABS.map((tab) => (
                  <Tab
                    key={tab.key}
                    value={tab.key}
                    label={`${tab.label} (${bookingTabCounts[tab.key] || 0})`}
                  />
                ))}
              </Tabs>

              {selectedBookingRequests.length > 0 ? (
                <Stack spacing={2}>
                  {visibleBookingRequests.map((request) => (
                    <BookingRequestCard
                      key={request.id}
                      request={request}
                      onUpdateBookingRequestStatus={updateBookingRequestStatusAction}
                      onUpdateBookingLifecycle={handleUpdateBookingLifecycle}
                    />
                  ))}
                  <ShowMoreButton
                    visibleCount={DEFAULT_VISIBLE_ITEMS}
                    totalCount={selectedBookingRequests.length}
                    expanded={showAllBookings}
                    onClick={() => setShowAllBookings((current) => !current)}
                    itemLabel="bookings"
                  />
                </Stack>
              ) : (
                <EmptyState
                  icon={<PendingActionsRoundedIcon />}
                  title={selectedBookingTab.emptyTitle}
                  description={selectedBookingTab.emptyDescription}
                />
              )}
            </Stack>
          ) : (
            <EmptyState
              icon={<PendingActionsRoundedIcon />}
              title="No reservation requests yet"
              description="When renters reserve your spaces, requests will show up here."
            />
          )}
        </DashboardSection>

        <DashboardSection
          id={DASHBOARD_SECTIONS.active}
          eyebrow="Rentals"
          title="Confirmed and active rentals"
          description="A focused view of paid or currently active rentals."
          expanded={expandedSections[DASHBOARD_SECTIONS.active]}
          onToggle={() => toggleSection(DASHBOARD_SECTIONS.active)}
          onEntered={() => handleSectionEntered(DASHBOARD_SECTIONS.active)}
          summary={
            <Chip
              label={`${confirmedCount + activeBookingCount} current`}
              color="success"
              size="small"
              sx={{ fontWeight: 900 }}
            />
          }
        >
          {confirmedAndActiveRequests.length > 0 ? (
            <Stack spacing={2}>
              {confirmedAndActiveRequests.slice(0, DEFAULT_VISIBLE_ITEMS).map((request) => (
                <BookingRequestCard
                  key={request.id}
                  request={request}
                  onUpdateBookingRequestStatus={updateBookingRequestStatusAction}
                  onUpdateBookingLifecycle={handleUpdateBookingLifecycle}
                />
              ))}
              {confirmedAndActiveRequests.length > DEFAULT_VISIBLE_ITEMS && (
                <Button
                  variant="text"
                  onClick={() => {
                    setBookingTab("active");
                    openSection(DASHBOARD_SECTIONS.requests);
                  }}
                  sx={{ alignSelf: "flex-start", fontWeight: 900 }}
                >
                  View all active rentals in Requests
                </Button>
              )}
            </Stack>
          ) : (
            <EmptyState
              icon={<TaskAltRoundedIcon />}
              title="No confirmed or active rentals"
              description="Paid rentals will appear here after renters complete checkout."
            />
          )}
        </DashboardSection>

        <DashboardSection
          id={DASHBOARD_SECTIONS.listings}
          eyebrow="Listings"
          title="Hosted listings"
          description="Manage your spaces. Pause and delete are locked while a rental is in progress."
          expanded={expandedSections[DASHBOARD_SECTIONS.listings]}
          onToggle={() => toggleSection(DASHBOARD_SECTIONS.listings)}
          onEntered={() => handleSectionEntered(DASHBOARD_SECTIONS.listings)}
          summary={
            <Stack className="storet-host-wrap-row" direction="row" spacing={1} useFlexGap flexWrap="wrap">
              <Chip label={`${activeCount} active`} color="success" size="small" sx={{ fontWeight: 900 }} />
              <Chip label={`${pausedCount} paused`} variant="outlined" size="small" sx={{ fontWeight: 900 }} />
            </Stack>
          }
        >
          {safeMyListings.length > 0 ? (
            <Stack spacing={2}>


              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0, 1fr)",
                  gap: 2,
                }}
              >
                {visibleListings.map((listing) => (
                  <HostListingCard
                    key={listing.id}
                    listing={listing}
                    onDeleteListing={deleteListingAction}
                    onToggleListingStatus={toggleListingStatusAction}
                    onResolveAvailability={openAvailabilityDecision}
                    hasBlockingBooking={blockingBookingListingIds.has(
                      String(listing.id)
                    )}
                    payoutStatus={payoutStatus}
                  />
                ))}
              </Box>

              <ShowMoreButton
                visibleCount={DEFAULT_VISIBLE_ITEMS}
                totalCount={safeMyListings.length}
                expanded={showAllListings}
                onClick={() => setShowAllListings((current) => !current)}
                itemLabel="listings"
              />
            </Stack>
          ) : (
            <EmptyState
              icon={<AddHomeWorkRoundedIcon />}
              title="No listings yet"
              description="Create your first storage listing to start the host side of Storet."
              action={
                <Button
                  component={RouterLink}
                  to={APP_ROUTES.createListing}
                  variant="contained"
                  startIcon={<AddHomeWorkRoundedIcon />}
                >
                  Create my first listing
                </Button>
              }
            />
          )}
        </DashboardSection>

        <DashboardSection
          id={DASHBOARD_SECTIONS.messages}
          eyebrow="Inbox"
          title="Message inbox"
          description="Renter questions sent from listing detail pages."
          expanded={expandedSections[DASHBOARD_SECTIONS.messages]}
          onToggle={() => toggleSection(DASHBOARD_SECTIONS.messages)}
          onEntered={() => handleSectionEntered(DASHBOARD_SECTIONS.messages)}
          summary={
            <Chip
              label={unreadMessageCount > 0 ? `${unreadMessageCount} unread` : `${safeHostMessages.length} total`}
              color={unreadMessageCount > 0 ? "primary" : "default"}
              size="small"
              sx={{ fontWeight: 900 }}
            />
          }
        >
          {safeHostMessages.length > 0 ? (
            <Stack spacing={2}>
              {visibleMessages.map((message) => (
                <MessageCard
                  key={message.id}
                  message={message}
                  onUpdateHostMessageStatus={updateHostMessageStatusAction}
                />
              ))}
              <ShowMoreButton
                visibleCount={DEFAULT_VISIBLE_ITEMS}
                totalCount={safeHostMessages.length}
                expanded={showAllMessages}
                onClick={() => setShowAllMessages((current) => !current)}
                itemLabel="messages"
              />
            </Stack>
          ) : (
            <EmptyState
              icon={<MailRoundedIcon />}
              title="No messages yet"
              description="Messages from renters will appear here after they contact you from a listing."
            />
          )}
        </DashboardSection>

        <DashboardSection
          id={DASHBOARD_SECTIONS.analytics}
          eyebrow="Analytics"
          title="Performance and revenue"
          summaryClassName="storet-analytics-summary-container"
          description="Backend-powered revenue, pipeline, rating, and listing performance insights."
          expanded={expandedSections[DASHBOARD_SECTIONS.analytics]}
          onToggle={() => toggleSection(DASHBOARD_SECTIONS.analytics)}
          onEntered={() => handleSectionEntered(DASHBOARD_SECTIONS.analytics)}
          summary={
            <Stack className="storet-analytics-summary" spacing={0.25} alignItems="flex-end">
              <Typography fontWeight={900} sx={{ fontVariantNumeric: "tabular-nums" }}>
                {formatMoneyExact(getHostAnalyticsSummaryValue(backendSummary, "grossRevenue", 0))}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {getHostAnalyticsSummaryValue(backendSummary, "paidPaymentCount", 0)} payments
              </Typography>
              <Chip label={backendAnalytics?.refreshedAt ? `Updated ${formatDateTime(backendAnalytics.refreshedAt)}` : "Snapshot"}
                variant="outlined" size="small" sx={{ fontWeight: 800 }} />
            </Stack>
          }
        >
          <Stack spacing={2.5}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
                gap: 1.5,
              }}
            >
              <MetricPill label="Booking conversion" value={formatPercent(conversionRate)} />
              <MetricPill label="Booked volume estimate" value={formatMoney(bookedVolumeEstimate)} />
              <MetricPill label="Average listing rating" value={averageRating.toFixed(1)} />
              <MetricPill label="Saved by renters" value={savedListingsCount} />
            </Box>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" },
                gap: 2,
              }}
            >
              <AnalyticsBarList
                title="Paid revenue"
                description="Stripe-confirmed payment volume by month."
                icon={<PaidRoundedIcon />}
                items={monthlyRevenueItems}
                valueFormatter={(value, item) => `${formatMoneyExact(value)} · ${item.paymentCount || 0} payments`}
              />

              <AnalyticsBarList
                title="Booking pipeline"
                description="Current request and rental lifecycle status counts."
                icon={<BarChartRoundedIcon />}
                items={statusBreakdownItems}
                valueFormatter={(value) => value}
              />
            </Box>

            {displayedListingAnalytics.length > 0 ? (
              <Stack spacing={2}>
                <Typography variant="h5">Listing performance</Typography>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" },
                    gap: 2,
                  }}
                >
                  {visiblePerformanceListings.map((listing) => (
                    <ListingPerformanceCard key={listing.id} listing={listing} />
                  ))}
                </Box>
                <ShowMoreButton
                  visibleCount={DEFAULT_VISIBLE_ITEMS}
                  totalCount={displayedListingAnalytics.length}
                  expanded={showAllPerformance}
                  onClick={() => setShowAllPerformance((current) => !current)}
                  itemLabel="performance cards"
                />
              </Stack>
            ) : (
              <EmptyState
                icon={<QueryStatsRoundedIcon />}
                title="No listing analytics yet"
                description="Create listings and collect renter activity to populate analytics."
              />
            )}
          </Stack>
        </DashboardSection>
          </Box>
        </Box>
      </Container>
      </Box>
    </>
  );
}

export default HostDashboardPanel;
