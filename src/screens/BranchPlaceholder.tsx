import { BranchEmpty } from '../components/BranchEmpty';

// Stand-in until the branch is built (steps 3 to 8). Plain look: the one line "Den här delen byggs i ett senare
// steg."; premium look: an empty state that leads back to Mitt Stockholm (only Minnen is unbuilt today).
export function BranchPlaceholder() {
  return <BranchEmpty branch="minnen" />;
}
