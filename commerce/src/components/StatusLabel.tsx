import {
  Bookmark,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { ApplicationStatus, SpaceStatus } from '../types';

export function SpaceStatusLabel({ status }: { status: SpaceStatus }) {
  switch (status) {
    case 'Offered':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5C451]">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>Offered</span>
        </span>
      );
    case 'Leased':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5CE0A8]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>Leased</span>
        </span>
      );
    case 'Reserved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#62C8FF]">
          <Bookmark className="h-3.5 w-3.5 shrink-0" />
          <span>Reserved</span>
        </span>
      );
    case 'Organizing':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D99B38]">
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
          <span>Organizing</span>
        </span>
      );
  }
}

export function ApplicationStatusLabel({ status }: { status: ApplicationStatus }) {
  switch (status) {
    case 'Approved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5CE0A8]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span>Approved</span>
        </span>
      );
    case 'Hold Placed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#62C8FF]">
          <Bookmark className="h-3.5 w-3.5 shrink-0" />
          <span>Hold Placed</span>
        </span>
      );
    case 'Pending Review':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5C451]">
          <Clock className="h-3.5 w-3.5 shrink-0" />
          <span>Pending Review</span>
        </span>
      );
    case 'Declined':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FF8A7A]">
          <XCircle className="h-3.5 w-3.5 shrink-0" />
          <span>Declined</span>
        </span>
      );
  }
}
