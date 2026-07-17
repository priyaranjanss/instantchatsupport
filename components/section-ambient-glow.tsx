type SectionAmbientGlowProps = {
  primary: string;
  secondary: string;
};

export default function SectionAmbientGlow({ primary, secondary }: SectionAmbientGlowProps) {
  return (
    <div className="absolute inset-x-0 -top-40 -bottom-40 z-0 pointer-events-none" aria-hidden="true">
      <div className={`absolute top-20 left-[8%] w-[30rem] h-[30rem] ${primary} rounded-full blur-[80px] opacity-[0.63]`} />
      <div className={`absolute top-[38%] right-[6%] w-96 h-96 ${secondary} rounded-full blur-[72px] opacity-[0.56]`} />
      <div className={`absolute bottom-12 left-[22%] w-[34rem] h-80 ${primary} rounded-full blur-[100px] opacity-[0.35]`} />
    </div>
  );
}
