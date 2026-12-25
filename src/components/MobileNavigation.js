import React, { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Avatar, Badge, Box, Button, Divider, Drawer, IconButton, List,
  ListItemButton, ListItemIcon, ListItemText, Stack, Typography, useMediaQuery,
} from "@mui/material";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ExploreRoundedIcon from "@mui/icons-material/ExploreRounded";
import NotificationsRoundedIcon from "@mui/icons-material/NotificationsRounded";
import HomeWorkRoundedIcon from "@mui/icons-material/HomeWorkRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import { APP_ROUTES } from "../routes/appRoutes";
import { APP_MODES } from "../constants/appEnums";
import { PHONE_MEDIA_QUERY } from "../utils/responsive";

const icons = {
  [APP_ROUTES.explore]: ExploreRoundedIcon,
  [APP_ROUTES.notifications]: NotificationsRoundedIcon,
  [APP_ROUTES.hostDashboard]: HomeWorkRoundedIcon,
  [APP_ROUTES.createListing]: HomeWorkRoundedIcon,
  [APP_ROUTES.profile]: PersonRoundedIcon,
  [APP_ROUTES.support]: HelpOutlineRoundedIcon,
  [APP_ROUTES.settings]: SettingsRoundedIcon,
};

// Separate phone navigation leaves the existing desktop toolbar unchanged.
export default function MobileNavigation({
  items, isLoggedIn, userName, activeMode, unreadCount = 0, canSwitchModes,
  canSelectRenterMode, canSelectHostMode, onModeSwitch, onLogout,
}) {
  const [open, setOpen] = useState(false);
  const isPhone = useMediaQuery(PHONE_MEDIA_QUERY);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); }, [pathname, isPhone]);
  const close = () => setOpen(false);

  return (
    <Stack className="storet-mobile-nav" direction="row" spacing={0.5} sx={{ display: { xs: "flex", sm: "none" }, ml: "auto", alignItems: "center" }}>
      {isLoggedIn ? (
        <IconButton component={NavLink} to={APP_ROUTES.notifications}
          aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
          color={pathname === APP_ROUTES.notifications ? "primary" : "default"}>
          <Badge badgeContent={unreadCount} max={99} color="error" aria-hidden="true"
            sx={{ "& .MuiBadge-badge": { border: "2px solid white", fontSize: 10, minWidth: 18, height: 18 } }}>
            <NotificationsRoundedIcon />
          </Badge>
        </IconButton>
      ) : <Button component={NavLink} to={APP_ROUTES.auth} size="small">Log in</Button>}
      <IconButton aria-label="Open navigation menu" aria-expanded={open}
        aria-controls={open ? "storet-mobile-navigation" : undefined} onClick={() => setOpen(true)}>
        <MenuRoundedIcon />
      </IconButton>
      <Drawer anchor="right" open={isPhone && open} onClose={close}
        slotProps={{ paper: { id: "storet-mobile-navigation", role: "dialog", "aria-modal": true,
          "aria-labelledby": "storet-mobile-menu-title", className: "storet-mobile-menu",
          sx: { width: "min(360px, 92vw)", maxWidth: "100%", p: 2.5, pt: "max(16px, env(safe-area-inset-top))",
            pb: "max(20px, env(safe-area-inset-bottom))", display: "flex", gap: 2 } } }}>
        <Stack direction="row" sx={{ width: "100%", alignItems: "center", justifyContent: "space-between" }}>
          <Typography id="storet-mobile-menu-title" variant="h6">Storet menu</Typography>
          <IconButton aria-label="Close navigation menu" onClick={close}><CloseRoundedIcon /></IconButton>
        </Stack>
        {isLoggedIn && <Box>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <Avatar sx={{ bgcolor: "primary.main" }}>{userName?.charAt(0)?.toUpperCase() || "S"}</Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography fontWeight={800} sx={{ overflowWrap: "anywhere" }}>{userName}</Typography>
            </Box>
          </Stack>
          {canSwitchModes && <Box sx={{ mt: 2 }}>
            <Stack direction="row" spacing={1}>
              {[[APP_MODES.RENTER, canSelectRenterMode], [APP_MODES.HOST, canSelectHostMode]].map(([mode, enabled]) => (
                <Button key={mode} fullWidth disabled={!enabled} aria-pressed={activeMode === mode}
                  variant={activeMode === mode ? "contained" : "outlined"}
                  onClick={() => { close(); onModeSwitch?.(mode); }}>{mode}</Button>
              ))}
            </Stack>
          </Box>}
        </Box>}
        <Divider />
        <List component="nav" aria-label="Main navigation" disablePadding sx={{ flex: 1 }}>
          {items.map(item => {
            const Icon = icons[item.to] || ExploreRoundedIcon;
            const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
            return <ListItemButton key={item.to} component={NavLink} to={item.to} selected={active} onClick={close}
              sx={{ borderRadius: 2.5, minHeight: 52, mb: 0.5, px: 1.5 }}>
              <ListItemIcon sx={{ minWidth: 38, color: active ? "primary.main" : "text.secondary" }}><Icon /></ListItemIcon>
              <ListItemText primary={item.label} slotProps={{ primary: { fontWeight: active ? 800 : 600 } }} />
              {item.to === APP_ROUTES.notifications && unreadCount > 0 &&
                <Box component="span" sx={{ bgcolor: "error.main", color: "white", borderRadius: 99, px: 1,
                  minWidth: 24, textAlign: "center", fontSize: 12, fontWeight: 800 }}>{unreadCount > 99 ? "99+" : unreadCount}</Box>}
            </ListItemButton>;
          })}
        </List>
        <Divider />
        {isLoggedIn ? onLogout && <Button color="inherit" variant="outlined" startIcon={<LogoutRoundedIcon />}
          onClick={() => { close(); onLogout(); }}>Log out</Button> : <Stack spacing={1}>
          <Button component={NavLink} to={APP_ROUTES.auth} variant="outlined" onClick={close}>Log in</Button>
          <Button component={NavLink} to={`${APP_ROUTES.auth}?mode=signup`} variant="contained" onClick={close}>Create account</Button>
        </Stack>}
      </Drawer>
    </Stack>
  );
}
