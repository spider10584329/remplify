'use client';

import { useEffect, useState } from 'react';
import { readFileAsBase64 } from '@/lib/file-encoding';
import type { StoredFilePayload } from '@/lib/agent-profile-types';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import IconButton from '@mui/material/IconButton';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import CloseIcon from '@mui/icons-material/Close';
import CreateNewFolderOutlinedIcon from '@mui/icons-material/CreateNewFolderOutlined';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png'];

export interface IdentityDocumentDetails {
  frontFileName: string | null;
  backFileName: string | null;
  frontFile?: StoredFilePayload | null;
  backFile?: StoredFilePayload | null;
}

export function hasIdentityDocument(details: IdentityDocumentDetails) {
  return Boolean(details.frontFileName || details.backFileName);
}

function FileSelectButton({
  fileName,
  inputId,
  onSelect,
}: {
  fileName: string | null;
  inputId: string;
  onSelect: (file: File, payload: StoredFilePayload) => void;
}) {
  const handleChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!ACCEPTED_TYPES.includes(file.type)) {
      window.alert('Please select a JPG or PNG file.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      window.alert('File size must not exceed 10 MB.');
      event.target.value = '';
      return;
    }

    try {
      const base64 = await readFileAsBase64(file);
      onSelect(file, { fileName: file.name, mimeType: file.type, base64 });
    } catch {
      window.alert('Failed to read the selected file.');
    }
    event.target.value = '';
  };

  return (
    <Box>
      <input
        id={inputId}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        hidden
        onChange={handleChange}
      />
      <Button
        component="label"
        htmlFor={inputId}
        fullWidth
        variant="outlined"
        sx={{
          py: 4,
          borderRadius: 2,
          borderStyle: 'dashed',
          borderWidth: 2,
          borderColor: 'info.light',
          bgcolor: 'rgba(25, 118, 210, 0.06)',
          color: 'info.main',
          textTransform: 'none',
          flexDirection: 'column',
          gap: 1,
          '&:hover': {
            borderStyle: 'dashed',
            borderWidth: 2,
            bgcolor: 'rgba(25, 118, 210, 0.1)',
            borderColor: 'info.main',
          },
        }}
      >
        <CreateNewFolderOutlinedIcon sx={{ fontSize: 36, color: 'info.main', opacity: 0.7 }} />
        <Typography variant="body2" fontWeight={600} color="info.main" sx={{ letterSpacing: '0.04em' }}>
          {fileName ? fileName : 'SELECT A FILE'}
        </Typography>
      </Button>
    </Box>
  );
}

interface EditIdentityDocumentDialogProps {
  open: boolean;
  initialDetails: IdentityDocumentDetails;
  onClose: () => void;
  onSave: (details: IdentityDocumentDetails) => void | Promise<void>;
}

export function EditIdentityDocumentDialog({
  open,
  initialDetails,
  onClose,
  onSave,
}: EditIdentityDocumentDialogProps) {
  const [details, setDetails] = useState<IdentityDocumentDetails>(initialDetails);

  useEffect(() => {
    if (open) {
      setDetails(initialDetails);
    }
  }, [open, initialDetails]);

  const handleSave = async () => {
    await onSave(details);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: {
          sx: { borderRadius: 2 },
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          pr: 1,
          fontWeight: 700,
          color: 'primary.main',
        }}
      >
        Change my identity document
        <IconButton aria-label="Close" onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ pt: 0 }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            gap: 3,
            alignItems: 'start',
          }}
        >
          <Stack spacing={2}>
            <FileSelectButton
              inputId="identity-document-front"
              fileName={details.frontFileName}
              onSelect={(_file, payload) =>
                setDetails((prev) => ({
                  ...prev,
                  frontFileName: payload.fileName,
                  frontFile: payload,
                }))
              }
            />
            <FileSelectButton
              inputId="identity-document-back"
              fileName={details.backFileName}
              onSelect={(_file, payload) =>
                setDetails((prev) => ({
                  ...prev,
                  backFileName: payload.fileName,
                  backFile: payload,
                }))
              }
            />
          </Stack>

          <Box>
            <Typography
              variant="body2"
              color="text.secondary"
              fontStyle="italic"
              fontWeight={600}
              sx={{ mb: 1.5 }}
            >
              Acceptable documents:
            </Typography>
            <Box
              component="ul"
              sx={{
                m: 0,
                pl: 2.5,
                color: 'text.secondary',
                fontStyle: 'italic',
                '& li': { mb: 0.75, lineHeight: 1.5 },
              }}
            >
              <Typography component="li" variant="body2">
                Identity card (2 files - 1 front/1 back)
              </Typography>
              <Typography component="li" variant="body2">
                Passport (1 file – 1 front)
              </Typography>
              <Typography component="li" variant="body2">
                Driving licence (2 files – 1 front/1 back)
              </Typography>
              <Typography component="li" variant="body2">
                Residence permit (2 files – 1 front/1 back)
              </Typography>
            </Box>
            <Typography
              variant="body2"
              color="text.secondary"
              fontStyle="italic"
              sx={{ mt: 2, lineHeight: 1.6 }}
            >
              Please note, files must be in color, in jpg or png format, and have a maximum size of
              10 MB.
            </Typography>
          </Box>
        </Box>

        <Typography
          variant="body2"
          color="text.secondary"
          fontStyle="italic"
          align="center"
          sx={{ mt: 3, lineHeight: 1.6 }}
        >
          After registration, your identity document will be checked to verify your identity. This
          check usually takes less than 30 minutes.
        </Typography>
      </DialogContent>

      <DialogActions sx={{ justifyContent: 'center', gap: 2, pb: 3, px: 3 }}>
        <Button
          variant="outlined"
          onClick={onClose}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: 2,
            px: 4,
            minWidth: 120,
            borderColor: 'grey.400',
            color: 'text.primary',
          }}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleSave}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: 2,
            px: 4,
            minWidth: 120,
            bgcolor: 'info.main',
            boxShadow: 'none',
            '&:hover': { bgcolor: 'info.dark', boxShadow: 'none' },
          }}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
