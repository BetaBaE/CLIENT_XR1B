// Importation des modules et composants nécessaires depuis react et react-admin
import {
  AutocompleteInput,
  Create,
  DateInput,
  FormDataConsumer,
  ReferenceInput,
  required,
  SimpleForm,
  TextInput,
  useGetIdentity,
} from "react-admin";
import { Alert, AlertTitle } from "@mui/material";
import { useInputStyleFilters } from "../global/DarkInputStyle";

// Durée de validité, identique à celle de l'API (AttestationFiscaliteQuery.js)
const VALIDITE_MOIS = 3;

// Date d'expiration : début + 3 mois, ramenée au dernier jour du mois si besoin (comme DATEADD)
const getDateExpiration = (dateDebut) => {
  const [annee, mois, jour] = String(dateDebut).slice(0, 10).split("-").map(Number);
  if (!annee || !mois || !jour) return null;
  const dernierJour = new Date(annee, mois + VALIDITE_MOIS, 0).getDate();
  return new Date(annee, mois - 1 + VALIDITE_MOIS, Math.min(jour, dernierJour));
};

// Avertissement uniquement : il ne bloque pas l'enregistrement
const AvertissementValidite = ({ dateDebut }) => {
  const expiration = dateDebut ? getDateExpiration(dateDebut) : null;
  const dejaExpiree = expiration !== null && expiration <= new Date();

  return (
    <Alert
      severity={dejaExpiree ? "error" : "warning"}
      variant="filled"
      sx={{ width: "100%", maxWidth: 650, mb: 2, fontSize: 16 }}
    >
      <AlertTitle sx={{ fontSize: 20, fontWeight: 700 }}>
        Nouvelle loi à partir du 01/01/2027
      </AlertTitle>
      L'attestation est valable <strong>3 mois</strong>, et non plus 6 mois
      comme avant.
      {expiration && (
        <div>
          {dejaExpiree
            ? "Attention, cette attestation est déjà expirée depuis le "
            : "Cette attestation expirera le "}
          <strong>{expiration.toLocaleDateString("fr-FR")}</strong>.
        </div>
      )}
    </Alert>
  );
};

// Définition et exportation du composant AttestationFournisseurCreate
const AttestationFournisseurCreate = (props) => {
  const validateDateRange = (value) => {
    if (!value) return undefined;

    const today = new Date();
    today.setHours(0, 0, 0, 0); // Normalize to start of day

    const inputDate = new Date(value);
    inputDate.setHours(0, 0, 0, 0); // Normalize to start of day

    const minDate = new Date(today);
    minDate.setDate(today.getDate() - 180); // 180 days ago

    if (inputDate > today) {
      return "La date ne peut pas être dans le futur";
    }

    if (inputDate < minDate) {
      return `La date ne peut pas être antérieure au ${minDate.toLocaleDateString()}`;
    }

    return undefined;
  };
  // Récupération de l'identité de l'utilisateur courant
  const { identity } = useGetIdentity();

  // Récupération de l'état de chargement et des erreurs pour l'identité de l'utilisateur
  const { isLoading, error } = useGetIdentity();
  if (isLoading) return <>Loading</>;
  if (error) return <>Error</>;

  return (
    <Create>
      <SimpleForm {...props}>
        <FormDataConsumer>
          {({ formData }) => (
            <AvertissementValidite dateDebut={formData?.dateDebut} />
          )}
        </FormDataConsumer>

        {/* Champ texte pour afficher le nom de l'utilisateur courant */}
        <TextInput
          defaultValue={identity?.username}
          label="vous êtes"
          hidden={false}
          sx={useInputStyleFilters}
          slotProps={{
            input: {
              readOnly: true,
              autoComplete: "off",
            },
          }}
          source="redacteur"
        />

        {/* Champ de saisie avec autocomplétion pour choisir un fournisseur */}
        <ReferenceInput
          source="idfournisseur"
          reference="fournisseurs"
          perPage={50}
          sort={{ field: "nom", order: "ASC" }}
        >
          <AutocompleteInput
            label="fournisseur"
            validate={required("choisir le fournisseur")}
            sx={useInputStyleFilters}
            slotProps={{
              input: {
                autoComplete: "off",
              },
            }}
            filterToQuery={(searchText) => ({ q: searchText })}
            matchSuggestion={() => true}
            optionText={(record) =>
              record?.id ? `${record.nom} | ${record.CodeFournisseur} ` : ""
            }
          />
        </ReferenceInput>

        {/* Champ de saisie de date pour la date de début de la convention */}
        <DateInput
          source="dateDebut"
          label="date debut convention"
          validate={[required("Date obligatoire"), validateDateRange]}
          sx={{ width: 650 }}
        />

        {/* Champ texte pour le numéro d'attestation */}
        <TextInput
          source="numAttestation"
          label="numero d'attestation"
          sx={useInputStyleFilters}
          slotProps={{
            input: {
              autoComplete: "off",
            },
          }}
        />
      </SimpleForm>
    </Create>
  );
};

export default AttestationFournisseurCreate;
