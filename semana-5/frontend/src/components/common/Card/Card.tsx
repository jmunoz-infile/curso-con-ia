import React from 'react';
import MuiCard from '@mui/material/Card';
import type { CardProps as MuiCardProps } from '@mui/material/Card';

interface CardProps extends MuiCardProps {}

export const Card = React.forwardRef<HTMLDivElement, CardProps>((props, ref) => {
  return <MuiCard ref={ref} {...props} />;
});

Card.displayName = 'Card';
