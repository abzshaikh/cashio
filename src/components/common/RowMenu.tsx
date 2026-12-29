import { useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import MoreHorizOutlinedIcon from '@mui/icons-material/MoreHorizOutlined';
import type { SvgIconComponent } from '@mui/icons-material';
import { IconAction } from './IconAction';

export interface RowMenuItem {
  label: string;
  icon: SvgIconComponent;
  onSelect: () => void;
  destructive?: boolean;
}

interface RowMenuProps {
  /** Accessible name for the trigger, e.g. "Actions for HDFC Salary". */
  label: string;
  items: RowMenuItem[];
}

export function RowMenu({ label, items }: RowMenuProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const open = Boolean(anchor);

  const handleOpen = (event: MouseEvent<HTMLElement>) => {
    // Rows can be clickable themselves; opening the menu isn't a row click.
    event.stopPropagation();
    setAnchor(event.currentTarget);
  };

  return (
    <>
      <IconAction
        label="Show actions"
        ariaLabel={label}
        aria-haspopup="menu"
        aria-expanded={open || undefined}
        onClick={handleOpen}
      >
        <MoreHorizOutlinedIcon />
      </IconAction>
      <Menu
        anchorEl={anchor}
        open={open}
        onClose={() => setAnchor(null)}
        onClick={(event) => event.stopPropagation()}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <MenuItem
              key={item.label}
              onClick={() => {
                // The menu has to finish closing, and hand focus back to its
                // button, before anything else opens. Otherwise it takes
                // focus away from the first field of the form it opened.
                flushSync(() => setAnchor(null));
                item.onSelect();
              }}
              sx={item.destructive ? { color: 'error.main' } : undefined}
            >
              <ListItemIcon>
                <Icon fontSize="small" />
              </ListItemIcon>
              <ListItemText slotProps={{ primary: { variant: 'body2' } }}>{item.label}</ListItemText>
            </MenuItem>
          );
        })}
      </Menu>
    </>
  );
}
