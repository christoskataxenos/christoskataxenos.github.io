import PromptWorkbench from '../../components/PromptWorkbench';

const build = process.env.GITHUB_RUN_ID
  ? `${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT}`
  : String(Date.now());

export default function PromptEngineeringPage() {
  return <PromptWorkbench build={build} />;
}
