'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogBody,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Network, Plus, X } from 'lucide-react';

const IPV4 =
  /^(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)$/;

const schema = z.object({
  ips: z
    .array(
      z
        .string()
        .trim()
        .min(1, 'IPv4 required')
        .refine((v) => IPV4.test(v), 'Enter a valid IPv4'),
    )
    .min(1, 'Add at least one IPv4'),
});

type FormValues = z.infer<typeof schema>;

interface AddIpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (ips: string[]) => Promise<void>;
  isSubmitting?: boolean;
}

export function AddIpDialog({
  open,
  onOpenChange,
  onSubmit,
  isSubmitting = false,
}: AddIpDialogProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { ips: [''] },
    mode: 'onBlur',
  });

  const ips = form.watch('ips');

  const close = (next: boolean) => {
    if (!next && !isSubmitting) form.reset({ ips: [''] });
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[420px]">
        <DialogHeader className="space-y-2 border-b border-sky-100/80 bg-sky-50/60 px-5 py-4 dark:border-sky-900/40 dark:bg-sky-950/30">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-300">
              <Network className="h-4 w-4" />
            </span>
            <div>
              <DialogTitle className="text-base">Add to gate</DialogTitle>
              <DialogDescription className="text-xs">
                New IPs land in Pending until reviewed.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="px-5 py-4">
          <Form {...form}>
            <form
              id="add-ip-gate-form"
              onSubmit={form.handleSubmit(async (data) => {
                await onSubmit(data.ips.map((ip) => ip.trim()).filter(Boolean));
              })}
              className="space-y-3"
            >
              <p className="text-xs font-medium text-slate-500">IPv4 list</p>
              <div className="max-h-[280px] space-y-2 overflow-y-auto">
                {ips.map((_, index) => (
                  <FormField
                    key={index}
                    control={form.control}
                    name={`ips.${index}`}
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="flex items-center gap-1.5">
                            <Input
                              placeholder="192.168.0.1"
                              className="h-10 rounded-xl border-sky-200/70 font-mono text-sm focus-visible:border-sky-400/60 focus-visible:ring-sky-400/20"
                              disabled={isSubmitting}
                              {...field}
                            />
                            {ips.length > 1 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-10 w-10 shrink-0 rounded-xl text-slate-400 hover:text-rose-600"
                                onClick={() =>
                                  form.setValue(
                                    'ips',
                                    ips.filter((_, i) => i !== index),
                                  )
                                }
                                disabled={isSubmitting}
                                aria-label="Remove IP"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
              </div>

              <button
                type="button"
                className="text-sm font-medium text-sky-600 hover:text-sky-700 disabled:opacity-50 dark:text-sky-400"
                onClick={() => form.setValue('ips', [...ips, ''])}
                disabled={isSubmitting}
              >
                + Add more
              </button>
            </form>
          </Form>
        </DialogBody>

        <DialogFooter className="gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/40">
          <Button
            type="button"
            variant="outline"
            className="rounded-xl"
            onClick={() => close(false)}
            disabled={isSubmitting}
          >
            Dismiss
          </Button>
          <Button
            type="submit"
            form="add-ip-gate-form"
            variant="primary"
            className="rounded-xl shadow-sm shadow-sky-500/20"
            disabled={isSubmitting}
          >
            <Plus className="h-4 w-4" />
            {isSubmitting ? 'Saving…' : 'Save to gate'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
