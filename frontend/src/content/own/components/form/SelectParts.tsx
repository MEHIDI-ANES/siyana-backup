import {
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  FormGroup,
  TextField,
  Typography
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PartMiniDTO } from 'src/models/owns/part';
import { useDispatch, useSelector } from '../../../../store';
import AddTwoToneIcon from '@mui/icons-material/AddTwoTone';
import { getPartsMini } from '../../../../slices/part';

interface SelectPartsProps {
  onChange: (parts: PartMiniDTO[]) => void;
  selected: number[];
}

export default function SelectParts({ onChange, selected }: SelectPartsProps) {
  const { t }: { t: any } = useTranslation();
  const dispatch = useDispatch();
  const { partsMini } = useSelector((state) => state.parts);
  const [selectedParts, setSelectedParts] = useState<PartMiniDTO[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [searchString, setSearchString] = useState<string>('');
  const [openModal, setOpenModal] = useState<boolean>(false);

  useEffect(() => {
    if (partsMini.length) {
      const newSelectedParts = selectedIds
        .map((id) => {
          return partsMini.find((part) => part.id == id);
        })
        .filter((part) => !!part);
      setSelectedParts(newSelectedParts);
    }
  }, [selectedIds, partsMini]);

  useEffect(() => {
    if (!selectedIds.length) setSelectedIds(selected);
  }, [selected]);

  useEffect(() => {
    dispatch(getPartsMini());
  }, []);

  const onSelect = (ids: number[]) => {
    setSelectedIds(Array.from(new Set([...selectedIds, ...ids])));
  };
  const onUnSelect = (ids: number[]) => {
    const newSelectedIds = selectedIds.filter((id) => !ids.includes(id));
    setSelectedIds(newSelectedIds);
  };
  return (
    <>
      <Dialog
        fullWidth
        maxWidth="sm"
        open={openModal}
        onClose={() => setOpenModal(false)}
      >
        <DialogTitle
          sx={{
            p: 3
          }}
        >
          <Typography variant="h4" gutterBottom>
            {t('select_parts')}
          </Typography>
        </DialogTitle>
        <DialogContent
          dividers
          sx={{
            p: 3
          }}
        >
          <Box>
            <TextField sx={{mb:1}} value={searchString} onChange={(event)=>setSearchString(event.target.value)} placeholder={t('search')} label={t('search')}/>
            <FormGroup>
              {partsMini.filter(part=>part.name.toLowerCase().includes(searchString.toLowerCase())).map((part) => (
                <FormControlLabel
                  onChange={(event, checked) => {
                    if (checked) {
                      onSelect([part.id]);
                    } else onUnSelect([part.id]);
                  }}
                  key={part.id}
                  control={<Checkbox checked={selectedIds.includes(part.id)} />}
                  label={part.name}
                />
              ))}
            </FormGroup>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => setOpenModal(false)}>
            {t('cancel')}
          </Button>
          <Button
            variant="contained"
            disabled={!selectedParts.length}
            onClick={() => {
              onChange(selectedParts);
              setOpenModal(false);
            }}
          >
            {t('add_parts')}
          </Button>
        </DialogActions>
      </Dialog>
      <Button startIcon={<AddTwoToneIcon />} onClick={() => setOpenModal(true)}>
        {t('add_parts')}
      </Button>
    </>
  );
}
