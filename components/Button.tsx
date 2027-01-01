import { ArrowDown } from "lucide-react";
import { motion } from "framer-motion";
export default function Button({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <motion.button whileHover={{ rotate: -3, scale: 1.05 }} whileTap={{ scale: 0.94 }} onClick={onClick} className="flex items-center gap-2 rounded-full border-2 border-ink bg-butter px-8 py-3 font-hand text-2xl font-bold shadow-[4px_4px_0_#1d2140]">
      {children} <ArrowDown size={20} />
    </motion.button>
  );
}
