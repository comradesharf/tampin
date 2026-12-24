import * as BaseForm from "@/components/tampin/forms/base";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogTitle,
  DialogTrigger,
} from "@/components/tampin/forms/ui/dialog";

export const {
  withForm,
  withFieldGroup,
  useTypedAppFormContext,
  useAppForm,
  extendForm,
} = BaseForm.extendForm({
  formComponents: {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogOverlay,
    DialogTitle,
    DialogTrigger,
  },
});
