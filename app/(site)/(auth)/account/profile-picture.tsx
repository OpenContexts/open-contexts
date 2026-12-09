"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { compressAvatar } from "@/components/markdown/compress-image";
import { Avatar, Button, Spinner } from "@/components/ui";
import { removeAvatar, uploadAvatar } from "@/lib/actions/avatar";
import { IMAGE_MAX_INPUT_BYTES, IMAGE_TYPES } from "@/lib/images";

/**
 * The account's profile picture, shown with its comments, and the buttons to choose, change or remove it. A chosen
 * picture is cropped to its middle square and made small in the browser (compressAvatar), then saved at once.
 */
export function ProfilePicture({ name, image }: { name: string; image?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function choose(file: File | undefined) {
    if (!file) return;
    setError(undefined);
    if (file.size > IMAGE_MAX_INPUT_BYTES) return setError("This file is too large. Please choose a smaller one.");
    startTransition(async () => {
      try {
        const picture = await compressAvatar(file);
        const url = URL.createObjectURL(picture.blob);
        setPreview(url);
        const data = new FormData();
        data.set("picture", new File([picture.blob], `picture.${IMAGE_TYPES[picture.type]}`, { type: picture.type }));
        const result = await uploadAvatar(data);
        if (result.error) {
          setPreview(undefined);
          setError(result.error);
        } else router.refresh();
      } catch (e) {
        setPreview(undefined);
        setError(e instanceof Error ? e.message : "The picture could not be read.");
      } finally {
        if (input.current) input.current.value = "";
      }
    });
  }

  function remove() {
    setError(undefined);
    startTransition(async () => {
      const result = await removeAvatar();
      if (result.error) setError(result.error);
      else {
        setPreview(undefined);
        router.refresh();
      }
    });
  }

  return (
    <div className="mb-6 flex items-center gap-5">
      {/* Never narrower than the picture: images may shrink to their box (max-width: 100%), which would make it an oval. */}
      <div className="relative flex-none">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local preview of the picture being saved
          <img src={preview} alt="" className="size-20 rounded-full object-cover ring-1 ring-rule-strong" />
        ) : (
          <Avatar name={name} image={image} className="size-20 text-2xl" />
        )}
        {pending && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-paper/60">
            <Spinner />
          </span>
        )}
      </div>
      <div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => input.current?.click()}>
            {image || preview ? "Change picture" : "Upload a picture"}
          </Button>
          {image && (
            <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={remove}>
              Remove
            </Button>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-1.5 text-sm text-brand">
            {error}
          </p>
        )}
        <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => choose(e.target.files?.[0])} />
      </div>
    </div>
  );
}
