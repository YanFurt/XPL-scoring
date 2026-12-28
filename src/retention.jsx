import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import React,{ useEffect,  useState } from 'react';
import {
  DndContext,
  closestCenter,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  useDroppable,DragOverlay
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  rectSortingStrategy,
  arrayMove
} from "@dnd-kit/sortable";
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  Typography,
  Stack,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import { gridColumnPositionsSelector } from "@mui/x-data-grid";

import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import {useTimer } from 'react-timer-hook';

dayjs.extend(utc)
dayjs.extend(timezone)


function MyTimer({ expiryTimestamp,func }) {
 
  const {
    totalSeconds,
    milliseconds,
    seconds,
    minutes,
    hours,
    days,
    isRunning,
    restart
  } = useTimer({ expiryTimestamp, onExpire: () => func(true) });

  useEffect(()=>{
    restart(expiryTimestamp)
  },[expiryTimestamp])
  return (
    <div style={{textAlign: 'center'}}>

      <h3 style={{marginTop:'5px',marginBottom:'5px'}}>Deadline</h3>
      <div style={{fontSize: '40px'}}>
        <span>{((days*24+hours).toString()).padStart(2, '0')}</span>:<span>{minutes.toString().padStart(2, '0')}</span>:<span>{seconds.toString().padStart(2, '0')}</span>
      </div>
    </div>
  );
}

function SortableElement({ player, containerId }) {
  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging
  } = useSortable({
    id: player._id,
    data: { containerId }
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1
  };

  return (
    <Paper
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      sx={{
        p: 1,
        cursor: 'grab'
      }}
      style={style}
    >
      {`${player.Player}`}
    </Paper>
  );
}

function SortableContainer({ containerId, elements }) {
  const disabled=!!(containerId=='Bench'&elements.length==5)
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isOver
  } = useDroppable({
    id: containerId,
    disabled :disabled
  });
  
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    cursor: disabled ? "not-allowed" : "grab",
     color: isOver ? 'green' : undefined,
     touchAction: 'none' 
  };

  return (<Box
      ref={setNodeRef}
      sx={{...{
        display: 'grid',
        gridTemplateColumns: elements.length>=10?'1fr 1fr':'1fr',
        columnGap: 2,
        rowGap: 1,
        backgroundColor: isOver ? 'action.hover' : undefined,
      },...style}}
    >
      <SortableContext
        items={elements.map(p => p._id)}
        strategy={rectSortingStrategy}
      >
        {elements.map((player, index) => (
          <SortableElement
            key={player._id}
            player={player}
            containerId={containerId}
          />
        ))}
      </SortableContext>
    </Box>
  );
}

function generateBenchLogs(newbench){
 


    return [`You are retaining ${newbench.length} Players, for a cost of ${{0:0,1:14,2:26,3:36}[newbench.length]} Cr`]
  
}



async function getTeam() {
  const host = process.env.NODE_ENV=='development' ?'http://127.0.0.1:8000' : window.location.origin
  //const host = process.env.NODE_ENV=='development' ?'http://127.0.0.1:8000' : window.location.origin
  try {
    const response = await fetch(`${host}/retentions`,{
      method: "POST",
      credentials:'include',
  });
    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }
    
    const data = await response.text();
    //console.log(data)
    return JSON.parse(data)
    //console.log(json);   i
  } catch (error) {
    console.error(error.message);
  }
}


async function setTeamState(body) {
  const host = process.env.NODE_ENV=='development' ?'http://127.0.0.1:8000' : window.location.origin
  //const host = process.env.NODE_ENV=='development' ?'http://127.0.0.1:8000' : window.location.origin
  try {
    const response = await fetch(`${host}/updateretentions`,{
      method: "POST",
      credentials:'include',
      body:JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json' // Explicitly setting the content type
    }
  });
    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }
    
    const data = await response.text();
    console.log(data)
    return JSON.parse(data)
    //console.log(json);   i
  } catch (error) {
    console.error(error.message);
  }
}


export  function SquadRetainer() {
  const MAX_BENCH = 3;

  const [players,setPlayers] = useState([])
  const [team, setTeam] = useState([]
  );
  const [bench, setBench] = useState(
    []
  );
  const [activeId,setActiveId]=useState(null)
  
  const [vcaplog,setVcaplog] = useState("")
  const [originalbench,setOriginalBench]=useState([])
  const [benchlogs,setBenchlogs]=useState([])
  
  const [lookup,setLookup] = useState({})
  const [deadline,setDeadline]= useState(false)
  const [open,setOpen]=useState(false)
  const [payload,setPayload] = useState({in:[],out:[]})


  const retdeadline = dayjs.tz('2027-01-01 00:00:00', "Asia/Kolkata").toDate();
  

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: 5 }
    }),
    useSensor(TouchSensor, {
      activationConstraint: { distance: 5 }
    })
  );

  
  useEffect( ()=>{ 
      (async () => {
        const {teamdata} = await getTeam()
        const bench = teamdata.filter(p => p.Retained);
        
        setPlayers(teamdata);
        setTeam(teamdata.filter(p => !p.Retained));
        setBench(bench);
        
        setOriginalBench(bench)
        setLookup(Object.fromEntries(
        teamdata.map(obj => [obj._id,{Player:obj.Player}])
        ))
        setBenchlogs([`You have retained ${bench.length} Players, for a cost of ${{0:0,1:14,2:26,3:36}[bench.length]} Cr`])
      })();}
      ,[])

  useEffect(()=>{

    const logs=generateBenchLogs(bench.map(p=>p._id))

    setBenchlogs(logs)
  },[bench])
  

  function handleDragStart(event) {
    const {active} = event;
    
    setActiveId(active.id);
  }

  const handleDragEnd = ({ active, over }) => {
  if (!over) return;

  const activeid = active.id;
  const overId = over.id;

  const from = active.data.current?.containerId;
  const to = over?.data.current?.containerId||over.id;
  
  if (from === to) {
    if (from === "Bench") {
      const oldIndex = bench.findIndex(p => p._id === activeid);
      const newIndex = bench.findIndex(p => p._id === overId);
      setBench(arrayMove(bench, oldIndex, newIndex));
    }

    if (from === "Team") {
      const oldIndex = team.findIndex(p => p._id === activeid);
      const newIndex = team.findIndex(p => p._id === overId);
      setTeam(arrayMove(team, oldIndex, newIndex));
    }

    return;
  }

  // TEAM → BENCH
  if (from === "Team" && to === "Bench") {
    const player = team.find(p => p._id === activeid);
    if (player.Captain || player.Vice_Captain) return;

    if (bench.length === MAX_BENCH && overId!=='Bench'){
        const swap = bench.find(p => p._id === overId)
        
        setTeam(team.map((c) =>  c._id == activeid?{...swap,Retained:false}:c ));
        setBench(bench.map((c) =>  c._id == overId? {...player,Retained:true}:c ));
        return
    };



    

    setTeam(team.filter(p => p._id !== activeid));
    setBench([...bench, { ...player, Bench: true }]);
  }

  // BENCH → TEAM
  if (from === "Bench" && to === "Team") {
    const player = bench.find(p => p._id === activeid);
     
    setTeam([...team,{...player,Retained:false}])
    setBench(bench.filter((c) =>  c._id!= activeid));

  }
};

const handleSubmit = ()=>{
  
  const temppayload = {old:originalbench,new:bench}
  console.log('ob',temppayload)

  
  setPayload(temppayload)
  setOpen(true)
}

const handleClose = ()=>{setOpen(false)}

const handleConfirm = async ()=>{
  

  const status = await setTeamState(payload);
  if(status=='Success'){
    
    
    
    setOriginalBench(bench)
    
    setBenchlogs(['Done'])
    setOpen(false)
    setPayload()
  }
  else if (status=='Too Late'){
    setBenchlogs(['Deadline passed'])
    setOpen(false)
  }
  
} 
 


  return (
    <div>
    {retdeadline&&<MyTimer expiryTimestamp={retdeadline} func={setDeadline}></MyTimer>}
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
            <DragOverlay>
        {activeId ? (
        <Table size="small">
            <TableBody>
            <TableRow>
                <TableCell>
                <Typography fontWeight={500}>
                    {lookup[activeId].Player}
                </Typography>
                </TableCell>
            </TableRow>
            </TableBody>
        </Table>
        ) : null}
        </DragOverlay>
      <Stack direction="row" spacing={3} justifyContent="center">
        {/* TEAM */}
        <Paper sx={{width:400, p: 2 }}>
          <Typography variant="h6" gutterBottom justifyContent='center' display='grid'>
            Playing Squad
          </Typography>

          <SortableContext
            items={team.map(p => p.Player)}
            strategy={verticalListSortingStrategy}
          >
            <SortableContainer key='Team' containerId="Team" elements={team}>
            </SortableContainer>
          </SortableContext>
        </Paper>

        {/* BENCH */}
        <Paper sx={{ width: 200, p: 2 }}>
          <Stack
            direction="row"
            justifyContent="space-around"
            alignItems="center"
            mb={1}
          >
            <Typography variant="h6" >Retentions</Typography>
            <Chip label={`${bench.length} / 3`} />
          </Stack>

          <SortableContext
            items={bench.map(p => p.Player)}
            strategy={verticalListSortingStrategy}
          >
            <SortableContainer key='Bench' containerId="Bench" elements={bench}>
            </SortableContainer>
          </SortableContext>
            <Divider sx={{ my: 2 }} />
          {benchlogs.map(a=><Typography key={a} variant="h8" gutterBottom justifyContent='center' display='grid'>
            {a}
          </Typography>)}
        </Paper>
      </Stack>
    </DndContext>
    <div style={{display:"flex",justifyContent:"center",paddingTop:'10px'}}>
    <Button
            variant="contained"
            color="primary"
            disabled={deadline}
            onClick={handleSubmit}
          >
            Submit
    </Button>
    <Dialog open={open} onClose={handleClose}>
        <DialogTitle>Summary</DialogTitle>
        <DialogContent>
          <Typography sx={{ whiteSpace: 'pre-wrap' }}>
            {benchlogs}
   
          </Typography>
          <br></br>
          <Typography>
            Do you want to confirm these changes?
          </Typography>
        </DialogContent>

        <DialogActions>
          <Button onClick={handleClose} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleConfirm} color="primary" variant="contained">
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
    </div>
    </div>
  );
}

