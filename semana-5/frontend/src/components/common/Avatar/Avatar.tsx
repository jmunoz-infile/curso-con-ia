import React from 'react';
import MuiAvatar from '@mui/material/Avatar';
import type { AvatarProps as MuiAvatarProps } from '@mui/material/Avatar';

interface AvatarProps extends MuiAvatarProps {
  initials?: string;
}

export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ initials, src, alt, ...props }, ref) => {
    return (
      <MuiAvatar
        ref={ref}
        src={src}
        alt={alt}
        {...props}
        sx={{
          width: 40,
          height: 40,
          ...props.sx,
        }}
      >
        {!src && (initials || alt?.charAt(0)?.toUpperCase())}
      </MuiAvatar>
    );
  }
);

Avatar.displayName = 'Avatar';
